"""Deterministic counts-only archive-month × filed FEI scope audit; never queries FDA."""
from collections import Counter
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE_COMMIT = "c2fa3bc801cb9d4edc3856bbc81f7011e641ae6b"
INPUTS = {
    "runtime": ("src/stago-history/runtime.json", "9e96f42d4d4ec66c815babb5d987b8e1b449a9d82887002a421b4a8ac1427945"),
    "inventory": ("lanes/g-publisher-archive-inventory/receipt.json", "5acd01ee94bc80b57d2acd64ec0e45b2a0def0f188d01b115df132501a30ed26"),
    "overlap": ("lanes/c03-archive-marginal-overlap/receipt.json", "93066f9806e042f5cde427b28f314935c532f47e2ad9f3df71535fd275c3e879"),
    "baseline": ("docs/audits/data-consolidation-baseline-2026-12-03.json", "95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89"),
    "weekly": ("lanes/c03-fda-weekly-directional-boundary/receipt.json", "11f74f8469c04a87a666350ba8cb9ae11380657aa3454c890eedacb5d78102d3"),
}


def require(test, message):
    if not test:
        raise ValueError(message)


def load_inputs(root=ROOT):
    docs = {}
    for name, (path, pin) in INPUTS.items():
        raw = (root / path).read_bytes()
        require(hashlib.sha256(raw).hexdigest() == pin, f"Changed {name} source")
        docs[name] = json.loads(raw)
    return docs


def reconcile(runtime, inventory, overlap, baseline, weekly):
    history = baseline["history"]
    selected = {x["fei"] for x in history["exactFeis"]}
    candidates = {x["fei"] for x in history["candidateFeis"]}
    require(len(history["exactFeis"]) == len(selected) == 10 and
            len(history["candidateFeis"]) == len(candidates) == 30 and not selected & candidates,
            "Selected/candidate denominators overlapped")
    unanchored = {x["historicalFei"] for x in weekly["heldHistoricalFeisNotSearchedAsExactRoleKeys"]}
    require(unanchored == {x["fei"] for x in history["exactFeis"] if not x["inSelectedListingProjection"]} ==
            {x["fei"] for x in overlap["historicalFeisAbsentFromBoundedWeeklyListingProjection"]["feis"]}
            and len(unanchored) == 3 and unanchored <= selected, "Weekly identity scope mismatch")
    require(all(x["weeklyRoleKey"] is None and x["manufacturerReportRows"] is None and
                x["importerReportRows"] is None for x in weekly["heldHistoricalFeisNotSearchedAsExactRoleKeys"]),
            "Weekly held roles must stay unknown")
    date = weekly["memberPackagingDateUnzoned"]
    require(date == overlap["historicalFeisAbsentFromBoundedWeeklyListingProjection"]["weeklyPackagingDate"] == "2026-11-30",
            "Wrong weekly archive package date")
    pairs = weekly["pairMatrix"]
    pair_keys = {(r["manufacturerFei"], r["importerFei"]) for r in pairs}
    anchored = selected - unanchored
    role_sets = ({a for a, _ in pair_keys}, {b for _, b in pair_keys})
    require(len(anchored) == 7 and len(pairs) == len(pair_keys) == 49 and
            all(keys == anchored for keys in role_sets) and
            pair_keys == {(a, b) for a in anchored for b in anchored},
            "Weekly exact directional pair matrix is incomplete, duplicated, or out of scope")
    listed = set(inventory["listedMonths"])
    reviewed = {m["month"] for m in runtime["months"]}
    require(len(listed) == len(inventory["listedMonths"]) == 131 and
            len(reviewed) == len(runtime["months"]) == 128 and reviewed <= listed, "Archive coverage denominator drift")
    require(sorted(listed - reviewed) == inventory["noPinnedWholeZipReceipt"], "Unknown months drift")
    keys, weights, totals = set(), Counter(), Counter()
    for row in runtime["rows"]:
        require(len(row) == 6 and type(row[-1]) is int and row[-1] > 0, "Invalid grouped weight")
        month, fei, *rest, weight = row
        key = tuple(row[:-1])
        require(month in reviewed and fei in selected and key not in keys, "Out-of-cohort or duplicate group")
        keys.add(key)
        weights[fei, month] += weight
        totals[month] += weight
    per_fei = Counter()
    for (fei, _), count in weights.items():
        per_fei[fei] += count
    require(per_fei == Counter({x["fei"]:x["archiveOccurrences"] for x in history["exactFeis"]}),
            "Baseline per-FEI totals differ")
    require(totals == Counter({m["month"]:m["exact"] for m in runtime["months"]}), "Monthly weighted totals differ")
    require(len(weights) == overlap["marginals"]["manufacturerFei"]["exactBins"] == 594 and
            sum(weights.values()) == runtime["audit"]["exact"] == overlap["archiveScopedManufacturerOccurrences"] == 13239 and
            len(keys) == overlap["fullRuntimeGroupBins"] == 4094, "Known marginals differ")

    def measured(ids):
        positive = {k:v for k,v in weights.items() if k[0] in ids}
        return {"fei_count":len(ids), "listed_month_slots":len(ids)*len(listed),
                "positive_slots":len(positive), "reviewed_no_match_slots":len(ids)*len(reviewed)-len(positive),
                "unknown_archive_slots":len(ids)*(len(listed)-len(reviewed)), "weighted_archive_occurrences":sum(positive.values())}

    def outside(ids):
        return {"fei_count":len(ids), "listed_month_slots":len(ids)*len(listed),
                "positive_slots":None, "reviewed_no_match_slots":None,
                "outside_historical_projection_slots":len(ids)*len(listed), "weighted_archive_occurrences":None}

    return {"schema_version":"c03-archive-role-month-reconciliation.1", "source_commit":SOURCE_COMMIT, "input_sha256":{k:p[1] for k,p in INPUTS.items()},
            "archive_months":{"listed":len(listed), "reviewed_upstream":len(reviewed), "unknown":len(listed-reviewed)},
            "weekly_anchor_snapshot":{"packaged_on_unzoned":date, "observed_exact_anchor_keys":len(anchored),
                                      "distinct_ordered_role_pair_keys":len(pair_keys),
                                      "date_role":"Current-at-capture package date, not historical role-effective date."},
            "manufacturer_selected_projection":measured(selected),
            "selected_manufacturer_disjoint_weekly_anchor_split":{
                "exact_weekly_anchor":measured(anchored),
                "no_exact_weekly_anchor":measured(unanchored),
            },
            "outside_projection_strata":{
                "manufacturer_identity_review_FEIs":outside(candidates),
                "filer_selected_manufacturer_FEIs":outside(selected),
                "filer_identity_review_FEIs":outside(candidates),
            },
            "limits":["Counts-only comparison of retained projections, not independent original replay.",
                      "Filer strata describe scope not observations; FEI cohorts were defined for review, not a company universe.",
                      "Reviewed no match means no row in the retained scoped projection under a reviewed archive month, not no import activity.",
                      "Annual or corporate shipper coverage, submission dates, ownership, operations, and cross-role totals are not inferred."]}


if __name__ == "__main__":
    print(json.dumps(reconcile(**load_inputs()), indent=2))
