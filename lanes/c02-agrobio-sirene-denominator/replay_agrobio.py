#!/usr/bin/env python3
"""Validate the pinned AGRO BIO SIREN and two exact public Sirene entries."""
import argparse
import hashlib
import json
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMMON = runpy.run_path(str(HERE.parent / "c02-fr-sirene-denominator" / "replay.py"))
require, date_only, source_clock = (COMMON[k] for k in ("require", "exact_day", "exact_unzoned_timestamp"))
SIREN = "304578438"
HISTORICAL, SEAT = SIREN + "00018", SIREN + "00026"
REQUESTS = (SIREN, HISTORICAL, SEAT)
CLOCKS = ("date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne")


def parse_legal_unit(response):
    results = response.get("results")
    require(response.get("total_results") == 1 and isinstance(results, list) and len(results) == 1,
            "expected one exact legal-unit result")
    unit = results[0]
    require(unit.get("siren") == SIREN and unit.get("nom_complet") == "AGRO BIO", "wrong legal-unit identity")
    require(unit.get("statut_diffusion") == "O", "legal-unit public diffusion not O")
    require(unit.get("opposition_diffusion_commerciale") is False, "changed RNE prospecting flag requires review")
    require(unit.get("siege", {}).get("siret") == SEAT, "different registered seat")
    require(COMMON["denominator"](unit) == (2, 1), "unexpected administrative denominator")
    return unit, {field: source_clock(unit.get(field)) for field in CLOCKS}


def establishment(key, unit):
    matches = unit.get("matching_etablissements")
    require(isinstance(matches, list) and len(matches) == 1, "expected one exact nested establishment")
    row = matches[0]
    require(row.get("siret") == key, "wrong exact SIRET")
    require(row.get("statut_diffusion_etablissement") == "O", "establishment public diffusion not O")
    require(not (set(CLOCKS) & row.keys()), "unexpected nested row update fields")
    is_seat = key == SEAT
    require(row.get("est_siege") is is_seat, "inconsistent exact seat designation")
    state, raw_created, raw_closed = [row.get(name) for name in ("etat_administratif", "date_creation", "date_fermeture")]
    created = date_only(raw_created)
    require((is_seat and state == "A" and raw_closed is None) or
            (not is_seat and state == "F" and date_only(raw_closed) >= created),
            "inconsistent administrative state or dates")
    return {"siret": key, "registryRole": "seat" if is_seat else "secondary",
            "registryCreationDate": raw_created, "administrativeState": state,
            "registryClosureDate": raw_closed, "publicDiffusionCode": "O",
            "coverageDisposition": "prior-reviewed-seat" if is_seat else "new-exact-key"}


def reconcile(responses):
    require(set(responses) == set(REQUESTS), "incomplete exact selector set")
    _, source_clocks = parse_legal_unit(responses[SIREN])
    entries = []
    for key in (HISTORICAL, SEAT):
        unit, clocks = parse_legal_unit(responses[key])
        require(clocks == source_clocks, "outer legal-unit clocks changed across selectors")
        entries.append(establishment(key, unit))
    return {
        "legalUnit": {"siren": SIREN, "legalName": "AGRO BIO", "registryEstablishments": len(entries),
                      "administrativelyOpen": sum(r["administrativeState"] == "A" for r in entries),
                      "administrativelyClosed": sum(r["administrativeState"] == "F" for r in entries),
                      "publicDiffusionCode": "O", "opposition_diffusion_commerciale": False,
                      "updateFieldsAsSupplied": source_clocks},
        "establishmentUpdateTimestampFromMatchingRecords": None, "establishments": entries,
    }


def replay(directory):
    expected = {f"{key}.json" for key in REQUESTS}
    require({p.name for p in directory.glob("*.json")} == expected, "wrong exact capture file set")
    responses, pins = {}, []
    for key in REQUESTS:
        raw = (directory / f"{key}.json").read_bytes()
        require(0 < len(raw) <= 300_000, "unexpected original byte count")
        responses[key] = json.loads(raw)
        pins.append({"requestKey": key, "url": COMMON["API"] + key, "bytes": len(raw),
                     "sha256": hashlib.sha256(raw).hexdigest(),
                     "locator": "/results/0" if key == SIREN else "/results/0/matching_etablissements/0"})
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-03", "publisher": "Insee Sirene, via DINUM",
        "dataset": COMMON["CATALOGUE"], "licence": COMMON["LICENCE"], "apiAccessTerms": COMMON["API_ACCESS_TERMS"],
        "apiFieldDefinitions": COMMON["API_FIELD_DEFINITIONS"], "apiIndexUpdateCode": COMMON["API_INDEX_UPDATE_CODE"],
        "rneProspectingRule": COMMON["RNE_PROSPECTING_RULE"], **reconcile(responses), "originals": pins,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    report = json.dumps(replay(args.captures), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(report, end="")
    else:
        require(report == (HERE / "receipt.json").read_text(), "pinned evidence changed; exact review required")
        print("Verified three original response pins and two exact administrative entries")
