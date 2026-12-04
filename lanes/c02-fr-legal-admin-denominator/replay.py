#!/usr/bin/env python3
"""Verify four separate legal-unit counts and five fixed public administrative SIRETs."""
import argparse
import hashlib
import json
import runpy
from pathlib import Path

HERE = Path(__file__).resolve().parent
C = runpy.run_path(str(HERE.parent / "c02-fr-sirene-denominator" / "replay.py"))
require, day, clock = (C[key] for key in ("require", "exact_day", "exact_unzoned_timestamp"))
CLOCKS = ("date_mise_a_jour", "date_mise_a_jour_insee", "date_mise_a_jour_rne")
# Only reviewed legal IDs and direct source seat IDs. Never seek unspecified keys.
UNITS = {
    "401011168": ("GOSTA", (3, 1), True, "40101116800036", ("40101116800028", "40101116800036")),
    "511603987": ("ARTEION", (4, 2), False, "51160398700021", ("51160398700021",)),
    "808514277": ("HOLDING GROUPE DIAGNOSTIC", (1, 1), True, "80851427700017", ("80851427700017",)),
    "989844345": ("STAGO HOLDING", (3, 1), True, "98984434500037", ("98984434500037",)),
}
PRIOR_KEYS = {"40101116800028", "40101116800036", "51160398700021", "98984434500037"}
REQUESTS = tuple(k for siren, (_, _, _, _, keys) in UNITS.items() for k in (siren, *keys))


def parent(response, siren):
    name, totals, opp, seat, _ = UNITS[siren]
    rows = response.get("results")
    require(response.get("total_results") == response.get("total_pages") == 1 and
            isinstance(rows, list) and len(rows) == 1, "not one exact public legal-unit envelope")
    row = rows[0]
    require((row.get("siren"), row.get("nom_raison_sociale")) == (siren, name), "wrong registry unit")
    require(row.get("statut_diffusion") == "O", "legal unit not publicly diffused")
    require(row.get("opposition_diffusion_commerciale") is opp, "changed RNE prospecting flag needs re-review")
    require(C["denominator"](row) == totals, "wrong registry totals for this legal unit")
    require(row.get("siege", {}).get("siret") == seat, "wrong exact registered seat")
    created = row.get("date_creation")
    day(created)
    return row, {f: clock(row.get(f)) for f in CLOCKS}, created


def reconcile(responses):
    require(set(responses) == set(REQUESTS), "wrong fixed selector scope")
    units = []
    for siren, (name, (total, reported_open), opp, seat, keys) in UNITS.items():
        top, clocks, unit_created = parent(responses[siren], siren)
        require(top.get("matching_etablissements") == [], "unexpected parent search match semantics")
        checked = []
        for key in keys:
            exact, these_clocks, same_created = parent(responses[key], siren)
            require(these_clocks == clocks and unit_created == same_created, "parent attribution drift")
            matches = exact.get("matching_etablissements")
            require(isinstance(matches, list) and len(matches) == 1, "not one exact nested establishment")
            row = matches[0]
            require(row.get("siret") == key and row.get("est_siege") is (key == seat),
                    "wrong exact SIRET or current seat designation")
            require(row.get("statut_diffusion_etablissement") == "O", "not a publicly diffused establishment")
            require(not (set(CLOCKS) & row.keys()), "new nested update field requires review")
            state = row.get("etat_administratif")
            created, closed = row.get("date_creation"), row.get("date_fermeture")
            original_day = day(created)
            require("date_fermeture" in row and
                    ((state == "A" and closed is None) or (state == "F" and day(closed) >= original_day)),
                    "inconsistent administrative status/closure fields")
            checked.append({"siret": key, "registryRoleAtCapture": "registered-seat" if key == seat else "not-current-seat",
                            "publicDiffusionCode": "O", "registryCreationDate": created, "administrativeState": state,
                            "registryClosureDate": closed, "establishmentUpdateTimestampFromMatchingRecord": None,
                            "keyDisposition": "existing-key-independently-checked" if key in PRIOR_KEYS else "new-exact-key"})
        missing = total-len(checked)
        checked_open = sum(r["administrativeState"] == "A" for r in checked)
        require(0 <= reported_open-checked_open <= missing, "checked status cannot reconcile to published totals")
        units.append({"siren": siren, "legalNameAsFiled": name, "publicDiffusionCode": "O",
                      "legalUnitRegistryCreationDate": unit_created, "opposition_diffusion_commerciale": opp,
                      "legalUnitSourceUpdateFieldsAsSupplied": clocks,
                      "denominator": {"sourceReportedEstablishmentRecords": total,
                                      "sourceReportedOpenEstablishmentRecords": reported_open,
                                      "exactRecordsChecked": len(checked), "exactOpenRecordsChecked": checked_open,
                                      "exactClosedRecordsChecked": len(checked)-checked_open,
                                      "additionalExactKeysUnresolved": missing,
                                      "status": "complete" if not missing else "partial"},
                      "establishments": checked})
    return units


def replay(directory):
    require({p.name for p in directory.glob("*.json")} == {f"{k}.json" for k in REQUESTS},
            "wrong exact captures")
    sources, responses = [], {}
    for key in REQUESTS:
        raw = (directory / f"{key}.json").read_bytes()
        require(0 < len(raw) <= 40_000, "unexpected original size")
        responses[key] = json.loads(raw)
        sources.append({"selector": key, "url": C["API"] + key, "bytes": len(raw),
                        "sha256": hashlib.sha256(raw).hexdigest(),
                        "locator": "/results/0" if key in UNITS else "/results/0/matching_etablissements/0"})
    units = reconcile(responses)
    summaries = [u["denominator"] for u in units]
    return {
        "schemaVersion": 1, "captureDateUtc": "2026-12-04", "publisher": "Insee Sirene, via DINUM",
        "dataset": C["CATALOGUE"], "licence": C["LICENCE"], "apiAccessTerms": C["API_ACCESS_TERMS"],
        "apiFieldDefinitions": C["API_FIELD_DEFINITIONS"], "apiIndexUpdateCode": C["API_INDEX_UPDATE_CODE"],
        "rneProspectingRule": C["RNE_PROSPECTING_RULE"],
        "coverage": {"legalUnitsChecked": len(units), "completeLegalUnits": sum(x["status"] == "complete" for x in summaries),
                     **{k: sum(s[k] for s in summaries) for k in summaries[0] if k != "status"},
                     "newExactSiretKeys": sum(e["keyDisposition"] == "new-exact-key" for u in units for e in u["establishments"]),
                     "newRuntimeRecords": 0},
        "units": units, "originals": sources,
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("captures", type=Path)
    p.add_argument("--emit", action="store_true")
    args = p.parse_args()
    out = json.dumps(replay(args.captures), indent=2, ensure_ascii=False) + "\n"
    if args.emit:
        print(out, end="")
    else:
        require(out == (HERE / "receipt.json").read_text(), "exact sources or coverage changed; review required")
        print("Verified four separate legal-unit denominators and five exact administrative rows")
