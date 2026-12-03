#!/usr/bin/env python3
"""Replay four exact BIOCYTEX corporate administrative selectors."""
import argparse
import hashlib
import json
import re
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMMON = runpy.run_path(str(HERE.parent/"c02-fr-sirene-denominator"/"replay.py"))
require = COMMON["require"]
exact_day = COMMON["exact_day"]
exact_timestamp = COMMON["exact_unzoned_timestamp"]
ROOT = "347897985"
SEAT = ROOT+"00045"
KEYS = (ROOT, ROOT+"00029", ROOT+"00037", SEAT)
CLOCKS = ("date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne")


def reconcile(records):
    require(set(records) == set(KEYS), "exact selector set mismatch")
    parent_metadata = None
    entries = []
    for key in KEYS:
        envelope = records[key]
        hits = envelope.get("results")
        require(envelope.get("total_results") == 1 and isinstance(hits, list) and len(hits) == 1,
                "not one exact result")
        root = hits[0]
        require(root.get("siren") == ROOT and root.get("nom_complet") == "BIOCYTEX", "wrong legal unit")
        require(root.get("statut_diffusion") == "O", "parent is not publicly diffused")
        require(root.get("opposition_diffusion_commerciale") is False, "RNE opposition flag changed; review required")
        require(root.get("siege", {}).get("siret") == SEAT, "different registered seat")
        metadata = {field:exact_timestamp(root.get(field)) for field in CLOCKS}
        totals = COMMON["denominator"](root)
        require(totals == (3, 1), "denominator did not match this receipt")
        if key == ROOT:
            parent_metadata = metadata
            continue
        require(metadata == parent_metadata, "parent update clocks changed across selectors")
        matches = root.get("matching_etablissements")
        require(isinstance(matches, list) and len(matches) == 1, "not one exact nested result")
        rec = matches[0]
        require(rec.get("siret") == key, "wrong nested SIRET")
        require(rec.get("statut_diffusion_etablissement") == "O", "establishment is not publicly diffused")
        require(not (set(CLOCKS) & rec.keys()), "unexpected nested update field")
        require(rec.get("est_siege") is (key == SEAT), "wrong nested seat flag")
        status, creation, closure = (rec.get(f) for f in ("etat_administratif", "date_creation", "date_fermeture"))
        created = exact_day(creation)
        require((status == "A" and closure is None and key == SEAT) or
                (status == "F" and key != SEAT and exact_day(closure) >= created),
                "invalid administrative state and date combination")
        municipality = rec.get("libelle_commune")
        require(isinstance(municipality, str) and re.fullmatch(r"[A-Z][A-Z '\-]+", municipality), "invalid municipality")
        entries.append({"siret":key, "registeredMunicipality":municipality, "registryRole":"seat" if key == SEAT else "secondary",
                        "registryCreationDate":creation, "administrativeState":status, "registryClosureDate":closure,
                        "coverageDisposition":"prior-reviewed-seat" if key == SEAT else "new-exact-key"})
    return {"legalUnit":{"siren":ROOT,"name":"BIOCYTEX","registryEstablishments":len(entries),
                        "administrativelyOpen":sum(r["administrativeState"] == "A" for r in entries),
                        "administrativelyClosed":sum(r["administrativeState"] == "F" for r in entries),
                        "updateFieldsAsSupplied":parent_metadata,"opposition_diffusion_commerciale":False},
            "establishmentUpdateTimestampFromMatchingRecords":None,"establishments":entries}


def replay(directory):
    require({p.name for p in directory.glob("*.json")} == {f"{k}.json" for k in KEYS}, "exact capture files mismatch")
    records, sources = {}, []
    for key in KEYS:
        raw = (directory/f"{key}.json").read_bytes()
        require(0 < len(raw) <= 300_000, "unexpected original size")
        records[key] = json.loads(raw)
        sources.append({"requestKey":key,"url":COMMON["API"]+key,"bytes":len(raw),"sha256":hashlib.sha256(raw).hexdigest(),
                        "locator":"/results/0" if key == ROOT else "/results/0/matching_etablissements/0"})
    return {"schemaVersion":1,"capturedOnUtc":"2026-12-03","publisher":"Insee Sirene, via DINUM",
            "dataset":COMMON["CATALOGUE"],"licence":COMMON["LICENCE"],"apiAccessTerms":COMMON["API_ACCESS_TERMS"],
            "apiFieldDefinitions":COMMON["API_FIELD_DEFINITIONS"],"apiIndexUpdateCode":COMMON["API_INDEX_UPDATE_CODE"],
            "rneProspectingRule":COMMON["RNE_PROSPECTING_RULE"],**reconcile(records),"originals":sources}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    result = json.dumps(replay(args.captures), ensure_ascii=False, indent=2)+"\n"
    if args.emit:
        print(result, end="")
    else:
        require(result == (HERE/"receipt.json").read_text(), "pinned evidence changed; rereview required")
        print("Verified four exact response pins and three administrative entries")
