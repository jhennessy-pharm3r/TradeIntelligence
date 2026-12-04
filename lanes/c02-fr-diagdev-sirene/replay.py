#!/usr/bin/env python3
"""Replay one company's exact, minimal public French Sirene cohort."""
import argparse
import hashlib
import json
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIREN, NAME = "503645665", "DIAGDEV"
CLOSED, SEAT = SIREN + "00012", SIREN + "00020"
SELECTORS = (SIREN, CLOSED, SEAT)
COMMON = runpy.run_path(str(HERE.parent / "c02-fr-sirene-denominator" / "replay.py"))
require, date = COMMON["require"], COMMON["exact_day"]
CLOCKS = ("date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne")


def unique_object(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), "duplicate JSON field")
    return result


def parent(envelope):
    rows = envelope.get("results")
    require(envelope.get("total_results") == envelope.get("total_pages") == envelope.get("page") == 1
            and isinstance(rows, list) and len(rows) == 1, "expected one result and one page")
    row = rows[0]
    require((row.get("siren"), row.get("nom_complet"), row.get("nom_raison_sociale")) == (SIREN, NAME, NAME),
            "wrong exact public legal unit")
    require(row.get("statut_diffusion") == "O" and row.get("etat_administratif") == "A",
            "changed public diffusion or legal-unit administrative state")
    require(COMMON["denominator"](row) == (2, 1), "changed reported establishment denominator")
    seat = row.get("siege", {})
    require(seat.get("siret") == SEAT and seat.get("est_siege") is True, "wrong registered seat context")
    date(row.get("date_creation"))
    return row, COMMON["parent_provenance"](row)


def exact_record(row, selector):
    matches = row.get("matching_etablissements")
    require(isinstance(matches, list) and len(matches) == 1, "wrong nested result count")
    match = matches[0]
    require(match.get("siret") == selector and match.get("est_siege") is (selector == SEAT),
            "wrong exact nested SIRET or seat flag")
    require(match.get("statut_diffusion_etablissement") == "O", "nested record not publicly diffused")
    require(not (set(CLOCKS) & match.keys()), "unexpected establishment update timestamp")
    created = date(match.get("date_creation"))
    require("date_fermeture" in match, "missing closure field")
    status, end = match.get("etat_administratif"), match["date_fermeture"]
    if selector == CLOSED:
        require(status == "F" and date(end) >= created, "invalid closed establishment dates or status")
    else:
        require(status == "A" and end is None, "invalid open seat status or closure")
    return {"siret": selector, "roleAsFiled": "registered-seat" if selector == SEAT else "non-seat",
            "registryCreationDate": match["date_creation"], "administrativeStatusAtCapture": status,
            "registryClosureDate": end, "publicDiffusionCode": "O"}


def reconcile(responses):
    require(set(responses) == set(SELECTORS), "wrong exact request set")
    row, clocks = parent(responses[SIREN])
    require(row.get("matching_etablissements") == [], "unexpected match in legal-unit lookup")
    observed = []
    for selector in (CLOSED, SEAT):
        other, dated = parent(responses[selector])
        require(dated == clocks and other["date_creation"] == row["date_creation"],
                "legal-unit date or rights mismatch across selectors")
        observed.append(exact_record(other, selector))
    return {
        "legalUnit": {"siren": SIREN, "legalName": NAME, "administrativeStatusAtCapture": "A",
                      "registryCreationDate": row["date_creation"], "publicDiffusionCode": "O",
                      "dateAndOppositionFieldsAsSupplied": clocks},
        "establishmentUpdateTimestampFromMatchingRecords": None,
        "establishmentCoverage": {"sourceReportedCount": 2, "exactCheckedKeys": 2, "administrativelyOpen": 1,
                                  "administrativelyClosed": 1, "unresolved": 0,
                                  "priorTrackedEstablishmentKeys": 0, "newExactEstablishmentKeys": 2},
        "establishments": observed,
    }


def replay(captures):
    require({x.name for x in captures.glob("*.json")} == {f"{k}.json" for k in SELECTORS}, "wrong capture set")
    entries, metadata = {}, []
    for key in SELECTORS:
        raw = (captures / f"{key}.json").read_bytes()
        require(0 < len(raw) <= 30_000, "unexpected body size")
        entries[key] = json.loads(raw, object_pairs_hook=unique_object)
        metadata.append({"requestKey": key, "url": COMMON["API"] + key, "bytes": len(raw),
                         "sha256": hashlib.sha256(raw).hexdigest(),
                         "locator": "/results/0" if key == SIREN else "/results/0/matching_etablissements/0"})
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04", "publisher": "Insee Sirene, served by DINUM",
        "dataset": COMMON["CATALOGUE"], "licence": COMMON["LICENCE"], "apiTerms": COMMON["API_ACCESS_TERMS"],
        "apiFieldDefinitions": COMMON["API_FIELD_DEFINITIONS"], "apiIndexUpdateCode": COMMON["API_INDEX_UPDATE_CODE"],
        "rneProspectingRule": COMMON["RNE_PROSPECTING_RULE"], **reconcile(entries), "originals": metadata,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("captures", type=Path)
    parser.add_argument("--emit", action="store_true")
    args = parser.parse_args()
    rendered = json.dumps(replay(args.captures), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(rendered, end="")
    else:
        require(rendered == (HERE / "receipt.json").read_text(), "original bytes or reviewed result changed")
        print("Verified three exact source bodies and two public administrative establishments")
