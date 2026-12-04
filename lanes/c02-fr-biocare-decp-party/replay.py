#!/usr/bin/env python3
"""Replay a six-field public procurement administrative record, not raw documents."""

import argparse
from datetime import date
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATASET = "decp-2022-marches-valides"
CATALOGUE = f"https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/{DATASET}"
RECORD_URL = (CATALOGUE + "/records?where=id+%3d+%222026F00222%22+AND+acheteur_id+%3d+%2213000501000033%22"
              "&select=id%2cacheteur_id%2cdatenotification%2cdatepublicationdonnees%2ctitulaire_id_1%2ctitulaire_typeidentifiant_1&limit=2")
LAW = "https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000046850496"
LICENCE = "https://www.data.gouv.fr/pages/legal/licences/etalab-2-0"
HOLDER = "84102571100018"
SIREN = "841025711"
BUYER = "13000501000033"
CONTRACT = "2026F00222"
JOIN_PATH = Path("lanes/c02-biocare-sirene-denominator/receipt.json")
JOIN_PIN = "0179acf7d78915f518db354372ff6e0ee1acc6a55432589ca2923efa2d723ac9"
FIELDS = {"id": "text", "acheteur_id": "text", "datenotification": "date",
          "datepublicationdonnees": "date", "titulaire_id_1": "text",
          "titulaire_typeidentifiant_1": "text"}
SOURCES = {"exact.json": RECORD_URL, "meta.json": CATALOGUE}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def day(text):
    require(isinstance(text, str) and date.fromisoformat(text).isoformat() == text, "invalid date precision")
    return text


def administrative_record(packet):
    require(set(packet) == {"total_count", "results"} and type(packet["total_count"]) is int
            and packet["total_count"] == 1 and isinstance(packet["results"], list)
            and len(packet["results"]) == 1, "expected one unique scoped procurement row")
    row = packet["results"][0]
    require(set(row) == set(FIELDS), "unexpected administrative field scope")
    require((row["id"], row["acheteur_id"]) == (CONTRACT, BUYER), "wrong exact buyer and contract key")
    require((row["titulaire_id_1"], row["titulaire_typeidentifiant_1"]) == (HOLDER, "SIRET"),
            "wrong exact SIRET holder in position 1")
    notified, published = day(row["datenotification"]), day(row["datepublicationdonnees"])
    require(notified < published, "unexpected notification and publication chronology")
    return {
        "contractIdAsFiled": CONTRACT, "buyerIdAsFiled": BUYER,
        "holderPosition1SiretAsFiled": HOLDER, "noticeReceiptDateAsFiled": notified,
        "essentialDataPublicationDateAsFiled": published,
    }


def dataset_metadata(packet):
    require(packet["dataset_id"] == DATASET, "wrong official dataset")
    meta = packet["metas"]["default"]
    require(meta["publisher"] == "DAJ" and meta["license"] == "Licence Ouverte v2.0 (Etalab)"
            and meta["license_url"] == "https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf",
            "unexpected reuse terms")
    for field, kind in FIELDS.items():
        require([x["type"] for x in packet["fields"] if x["name"] == field] == [kind], "field schema changed")
    return {"datasetId": DATASET, "publisherAsSupplied": meta["publisher"],
            "licenceAsSupplied": meta["license"], "licenceUrl": LICENCE,
            "datasetModifiedAsSupplied": meta["modified"], "fieldDefinitionSource": LAW}


def registry_reference(raw):
    require(hashlib.sha256(raw).hexdigest() == JOIN_PIN, "prior exact registry evidence changed")
    packet = json.loads(raw)
    unit = packet["legalUnit"]
    require(unit["siren"] == SIREN and unit["legalName"] == "STAGO BIOCARE"
            and unit["opposition_diffusion_commerciale"] is True
            and [e["siret"] for e in packet["establishments"] if e["siret"] == HOLDER] == [HOLDER],
            "wrong prior holder key or scope")
    return {"legalNameInSeparateRegister": unit["legalName"], "holderSiren": SIREN,
            "exactSiretLink": HOLDER, "priorReceipt": str(JOIN_PATH), "priorReceiptSha256": JOIN_PIN,
            "useRestriction": "administrative evidence only; not for commercial prospecting or solicitation"}


def replay(originals):
    bodies, source = {}, []
    for name, url in SOURCES.items():
        raw = (originals / name).read_bytes()
        require(0 < len(raw) <= 25_000, "original too large for exact scoped replay")
        bodies[name] = json.loads(raw)
        source.append({"file": name, "url": url, "representation": "HTTP-decoded JSON",
                       "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()})
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04", "jurisdiction": "FR",
        "disposition": "one administrative party observation; no canonical or runtime admission",
        "publisher": dataset_metadata(bodies["meta.json"]),
        "record": administrative_record(bodies["exact.json"]),
        "holderIdentityAnchor": registry_reference((HERE.parents[1] / JOIN_PATH).read_bytes()),
        "limitations": [
            "Position 1 is a holder field, not proof of sole holder. Buyer is only the as-filed key.",
            "No purchase, payment, delivery, execution, trade, ownership or operating conclusion.",
            "The contract key is scoped to its buyer; the dates are distinct from signature or website capture.",
        ],
        "originals": source,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    text = json.dumps(replay(args.originals), indent=2, ensure_ascii=False) + "\n"
    if args.emit:
        print(text, end="")
    else:
        require(text == (HERE / "receipt.json").read_text(), "original pins or facts changed")
        print("Verified one exact scoped administrative contract-party record")


if __name__ == "__main__":
    main()
