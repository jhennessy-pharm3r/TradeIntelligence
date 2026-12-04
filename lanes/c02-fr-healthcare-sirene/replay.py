#!/usr/bin/env python3
"""Replay the two exact DINUM administrative selectors for STAGO HEALTHCARE."""
import argparse
import hashlib
import json
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMMON = runpy.run_path(str(HERE.parent / "c02-fr-sirene-denominator" / "replay.py"))
require = COMMON["require"]
SIREN, NAME = "844852087", "STAGO HEALTHCARE"
SEAT = SIREN + "00015"
REQUESTS = (SIREN, SEAT)
CLOCKS = {"date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne"}


def legal_unit(response):
    rows = response.get("results")
    require(response.get("total_results") == response.get("total_pages") == response.get("page") == 1 and
            isinstance(rows, list) and len(rows) == 1, "expected one single-page exact legal unit")
    row = rows[0]
    require((row.get("siren"), row.get("nom_complet"), row.get("nom_raison_sociale")) == (SIREN, NAME, NAME),
            "legal-unit identity mismatch")
    require(row.get("statut_diffusion") == "O", "legal-unit public diffusion not O")
    require(row.get("etat_administratif") == "A", "changed legal-unit administrative status")
    COMMON["exact_day"](row.get("date_creation"))
    require(COMMON["denominator"](row) == (1, 1), "unexpected administrative denominator")
    seat = row.get("siege", {})
    require(seat.get("siret") == SEAT and seat.get("est_siege") is True, "different registered seat")
    require(row.get("opposition_diffusion_commerciale") is False,
            "commercial prospecting opposition absent or changed; review required")
    provenance = {key: COMMON["exact_unzoned_timestamp"](row.get(key)) for key in sorted(CLOCKS)}
    provenance["opposition_diffusion_commerciale"] = False
    return row, provenance


def reconcile(responses):
    require(set(responses) == set(REQUESTS), "wrong exact selector set")
    parent, clocks = legal_unit(responses[SIREN])
    exact, exact_clocks = legal_unit(responses[SEAT])
    require(parent.get("matching_etablissements") == [] and exact_clocks == clocks,
            "unexpected selector response or inconsistent legal-unit timestamps")
    require(exact["date_creation"] == parent["date_creation"], "legal-unit creation changed across selectors")
    matches = exact.get("matching_etablissements")
    require(isinstance(matches, list) and len(matches) == 1, "expected exactly one nested match")
    row = matches[0]
    require(row.get("siret") == SEAT and row.get("est_siege") is True, "wrong exact nested SIRET or role")
    require(row.get("statut_diffusion_etablissement") == "O", "establishment public diffusion not O")
    require(not (CLOCKS & row.keys()), "unexpected nested establishment update fields")
    COMMON["exact_day"](row.get("date_creation"))
    require(row.get("etat_administratif") == "A" and "date_fermeture" in row and row["date_fermeture"] is None,
            "unexpected administrative establishment state or closure")
    return {
        "legalUnit": {"siren": SIREN, "legalName": NAME, "registryCreationDate": parent["date_creation"],
                      "administrativeState": "A", "registryEstablishments": 1, "administrativelyOpen": 1,
                      "administrativelyClosed": 0, "publicDiffusionCode": "O",
                      "opposition_diffusion_commerciale": clocks["opposition_diffusion_commerciale"],
                      "updateFieldsAsSupplied": {f: v for f, v in clocks.items() if f in CLOCKS}},
        "establishmentUpdateTimestampFromMatchingRecord": None,
        "coverage": {"sourceReported": 1, "exactChecked": 1, "unresolved": 0,
                     "existingExactKeys": 0, "newExactKeys": 1},
        "establishments": [{"siret": SEAT, "registryRole": "seat", "registryCreationDate": row["date_creation"],
                            "administrativeState": "A", "registryClosureDate": None, "publicDiffusionCode": "O",
                            "coverageDisposition": "new-exact-key"}],
    }


def unique_object(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate JSON field")
    return result


def replay(directory):
    require({p.name for p in directory.glob("*.json")} == {f"{key}.json" for key in REQUESTS},
            "wrong capture file set")
    responses, originals = {}, []
    for key in REQUESTS:
        raw = (directory / f"{key}.json").read_bytes()
        require(0 < len(raw) <= 30_000, "unexpected original byte count")
        responses[key] = json.loads(raw, object_pairs_hook=unique_object)
        originals.append({"requestKey": key, "url": COMMON["API"] + key, "bytes": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest(),
                          "locator": "/results/0" if key == SIREN else "/results/0/matching_etablissements/0"})
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04", "publisher": "Insee Sirene, via DINUM",
        "dataset": COMMON["CATALOGUE"], "licence": COMMON["LICENCE"], "apiAccessTerms": COMMON["API_ACCESS_TERMS"],
        "apiFieldDefinitions": COMMON["API_FIELD_DEFINITIONS"], "apiIndexUpdateCode": COMMON["API_INDEX_UPDATE_CODE"],
        "rneProspectingRule": COMMON["RNE_PROSPECTING_RULE"], **reconcile(responses), "originals": originals,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    result = json.dumps(replay(args.captures), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(result, end="")
    else:
        require(result == (HERE / "receipt.json").read_text(), "pinned evidence changed; exact review required")
        print("Verified two original response pins and one exact public administrative establishment record")
