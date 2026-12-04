#!/usr/bin/env python3
"""Replay bounded open INVIMA counts. No individual device rows are admitted."""
import argparse
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlencode

HERE = Path(__file__).resolve().parent
BASE = "https://www.datos.gov.co"
REG, CERT = "y4qt-w6tk", "ymcw-dsmk"
OWNER = "Instituto Nacional de Vigilancia de Medicamentos y Alimentos - INVIMA, Bogotá D.C."
PREFIX = ("(upper(nombre_rol) like 'DIAGNOSTICA STAGO%' OR upper(nombre_rol) like 'TCOAG%' OR "
          "upper(nombre_rol) like 'HEMOSONICS%' OR upper(nombre_rol) like 'STAGO SAS%')")
MAKER = PREFIX + " AND upper(rol)='FABRICANTE'"
BRANDS = ("(upper(marca) = 'STAGO' OR upper(marca) = 'DIAGNOSTICA STAGO' OR "
          "upper(marca) = 'TCOAG' OR upper(marca) = 'HEMOSONICS')")
CERT_TITLE = ("(upper(producto) like 'COAGULOMETRO%' OR upper(producto) like 'COAGULÓMETRO%' OR "
              "upper(producto) like 'ANALIZADOR%COAGULAC%')")
SET = {
    "any-keyword": (REG, f"{MAKER} AND upper(prodcuto) like '%COAGULOM%'", 0),
    "analyser": (REG, f"{MAKER} AND upper(prodcuto) like '%ANALIZADOR%'", 0),
    "safe-exact-device-stems": (REG, f"{MAKER} AND upper(prodcuto) like '%STA%MAX%'", 0),
    "instrument": (REG, f"{MAKER} AND upper(prodcuto) like '%INSTRUMENT%'", 0),
    "positive-control": (REG, "upper(prodcuto) like 'COAGUL%'", 49),
    "aux-count": (CERT, f"{BRANDS} AND {CERT_TITLE}", 0),
}
# INVIMA-derived data only: CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
# Fuente: Portal de Datos Abiertos www.datos.gov.co; see receipt for source date and scope.
ROLE_COUNTS = {
    "DIAGNOSTICA STAGO S.A.S": 21, "DIAGNOSTICA STAGO S.A.S.": 7,
    "TCOAG IRELAND LIMITED": 5, "TCOAG IRELAND LTD": 1, "TCOAG IRELAN LIMITED": 2,
}


def require(ok, why):
    if not ok:
        raise ValueError(why)


def url(dataset, fields):
    return f"{BASE}/resource/{dataset}.json?" + urlencode(fields, quote_via=quote)


def endpoints():
    rows = {"metadata": f"{BASE}/api/views/{REG}", "aux-schema": f"{BASE}/api/views/{CERT}"}
    rows["aggregate"] = url(REG, {"$select":"nombre_rol,rol,count(*) as row_count", "$where":PREFIX,
                                  "$group":"nombre_rol,rol", "$order":"nombre_rol,rol", "$limit":50})
    for key, (dataset, where, _) in SET.items():
        rows[key] = url(dataset, {"$select":"count(*) as matching_rows", "$where":where})
    return rows


def source_metadata(value, exact):
    require((value.get("id"), value.get("attribution"), value.get("licenseId"), value.get("publicationStage")) ==
            (exact, OWNER, "CC_40_BY_SA", "published"), "wrong publisher dataset, scope or licence")
    stamp = value.get("rowsUpdatedAt")
    require(type(stamp) is int and stamp > 0, "missing exact publisher data update time")
    instant = datetime.fromtimestamp(stamp, timezone.utc).isoformat().replace("+00:00", "Z")
    return {"dataset": exact, "rowsUpdatedAtEpochAsSupplied": stamp, "lastDataUpdateUtc": instant,
            "licenceIdentifierAsSupplied": "CC_40_BY_SA"}


def observed_count(value, expected):
    require(isinstance(value, list) and value == [{"matching_rows": str(expected)}],
            "wrong exact aggregate or missing result, not a verified zero")
    return expected


def roles(value):
    require(isinstance(value, list) and len(value) == len(ROLE_COUNTS), "wrong role screening shape")
    actual = {}
    for row in value:
        require(set(row) == {"nombre_rol", "rol", "row_count"} and row["rol"] == "FABRICANTE",
                "unexpected scope or nonmanufacturer role")
        label = row["nombre_rol"]
        require(label in ROLE_COUNTS and label not in actual and row["row_count"] == str(ROLE_COUNTS[label]),
                "changed literal role rows")
        actual[label] = ROLE_COUNTS[label]
    require(actual == ROLE_COUNTS, "changed exact manufacturer aggregates")
    return {"literalCompanyRoleStrings": len(actual), "manufacturerSourceRows": sum(actual.values())}


def replay(directory):
    links = endpoints()
    require({p.name for p in directory.glob("*.json")} == {f"{k}.json" for k in links},
            "wrong exact source object set")
    bodies, originals = {}, []
    for k, source in links.items():
        raw = (directory / f"{k}.json").read_bytes()
        require(0 < len(raw) < 400_000, "capture size exceeds bound")
        bodies[k] = json.loads(raw)
        originals.append({"object": k, "url": source, "bytes": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest()})
    return {"schemaVersion":1, "capturedOnUtc":"2026-12-04",
            "publisher":OWNER, "mandatoryAttribution":"Fuente: Portal de Datos Abiertos www.datos.gov.co",
            "accessAndReuseTerms":"https://herramientas.datos.gov.co/terminos",
            "licence":"https://creativecommons.org/licenses/by-sa/4.0/",
            "sourceVintage":[source_metadata(bodies["metadata"], REG), source_metadata(bodies["aux-schema"], CERT)],
            "fixedManufacturerSelectorCoverage": roles(bodies["aggregate"]),
            "counts":{k:observed_count(bodies[k], expected) for k, (_, _, expected) in SET.items()},
            "publishedDeviceOrRuntimeRecords":0, "originals":originals}


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("captures", type=Path)
    p.add_argument("--emit", action="store_true")
    args = p.parse_args()
    out = json.dumps(replay(args.captures), indent=2, ensure_ascii=False) + "\n"
    if args.emit:
        print(out, end="")
    else:
        require(out == (HERE / "receipt.json").read_text(), "exact snapshot changed; re-review required")
        print("Verified two INVIMA source vintages and seven aggregate selectors")
