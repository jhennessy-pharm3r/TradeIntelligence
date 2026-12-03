#!/usr/bin/env python3
"""Offline C03 exact marginal and conservative overlap replay; aggregate input only."""

import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PIN = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b"
UPSTREAM_PATH = "data/regulated/stago_import_audit.json"
FILE_PINS = {
    "upstream": (UPSTREAM_PATH, 436279, "5226d629299fe1f0f2c745155d4c591238d53848c8206a41247bcbb7e4b13bb4"),
    "runtime": ("src/stago-history/runtime.json", 254227, "9e96f42d4d4ec66c815babb5d987b8e1b449a9d82887002a421b4a8ac1427945"),
    "member": ("lanes/g-current-archive-receipt-reconciliation/receipt.json", 84869, "efc6dfaadf29ad753f051f380470f04d9044dcda13ce03e9ca216089b9dfd8ca"),
    "registry": ("docs/audits/stago-original-coverage-recheck-2026-12-03.json", 6787, "cdad08f9da404bb137b3b7de1ece0547051b51323d924bfb1c585dd3d50c4b8d"),
    "publisher": ("lanes/g-publisher-archive-inventory/receipt.json", 3043, "5acd01ee94bc80b57d2acd64ec0e45b2a0def0f188d01b115df132501a30ed26"),
}
DIMENSIONS = {
    "manufacturerFei": ("by_manufacturer_fei", "fei", 0),
    "reportedOrigin": ("by_reported_origin", "country", 1),
    "fdaCommodityCode": ("by_fda_product_code", "fda_product_code", 2),
}


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def positive(value):
    return type(value) is int and value > 0


def string(value):
    return isinstance(value, str) and bool(value)


def input_bytes(name, raw):
    path, size, digest = FILE_PINS[name]
    require(len(raw) == size and sha256(raw).hexdigest() == digest, f"Unreviewed bytes: {path}")

    def unique(fields):
        obj = dict(fields)
        require(len(obj) == len(fields), "Duplicate JSON property")
        return obj

    return json.loads(raw, object_pairs_hook=unique)


def match_marginal(month_groups, reference, field, position):
    projected = Counter()
    for month, groups in month_groups.items():
        for key, count in groups.items():
            projected[month, key[position]] += count
    claimed = {}
    for row in reference:
        require(set(row) == {"month", field, "line_rows"} and string(row[field])
                and positive(row["line_rows"]), "Invalid upstream marginal bin")
        key = row["month"], row[field]
        require(key not in claimed, "Duplicate upstream marginal bin")
        claimed[key] = row["line_rows"]
    require(projected == claimed, f"Source projection marginal differs: {field}")
    return {"exactBins": len(projected), "occurrencesInThisProjection": sum(projected.values())}


def overlap_bounds(first, second, repeated):
    # For each exact full group, overlap cannot exceed the smaller month count.
    # For a subset S of those groups, the 35 shared occurrences can allocate at
    # most capacity(S) within S or capacity(not S) outside it.
    shared = first & second
    bound = sum(shared.values())
    require(positive(repeated) and repeated <= bound,
            "Reported repeated member exceeds possible common-group capacity")
    result = {"commonGroupBins": len(shared), "commonGroupCapacity": bound,
              "reportedRepeatedExactOccurrencesPerMonth": repeated,
              "monthsGroupCounts": [len(first), len(second)],
              "monthsExactOccurrenceCounts": [sum(first.values()), sum(second.values())]}
    for position, name in enumerate(("manufacturerFei", "reportedOrigin", "fdaCommodityCode", "fdaDisposition")):
        totals = Counter()
        for key, count in shared.items():
            totals[key[position]] += count
        bounds = [{"value": key, "lower": max(0, repeated - (bound - cap)), "upper": min(repeated, cap)}
                  for key, cap in sorted(totals.items())]
        # The bounded public FEI worklist is useful in full. Other dimensions
        # publish only positive lower bounds, not detailed underlying bins.
        result[name + "Bounds"] = bounds if position == 0 else [x for x in bounds if x["lower"] > 0]
    return result


def reconcile(upstream, runtime, member, registry, publisher):
    require(runtime["upstreamCommit"] == member["upstream"]["commit"] == registry["upstreamCommit"]
            == publisher["upstreamCommit"] == PIN and runtime["tier"] == "reviewed-upstream"
            and upstream["full_history_complete"] is False,
            "Wrong upstream metadata vintage or tier")
    months = {item["month"]: item for item in runtime["months"]}
    listed = publisher["listedMonths"]
    unresolved = publisher["noPinnedWholeZipReceipt"]
    require(len(months) == len(runtime["months"]) == 128 and len(listed) == len(set(listed)) == 131
            and set(months) <= set(listed) and sorted(set(listed) - set(months)) == sorted(unresolved)
            and set(unresolved) - set(runtime["unknown"]) == set(publisher["newlyListed"])
            and sorted(months) == upstream["source_periods"],
            "Archive month coverage differs between evidence tiers")
    month_groups = defaultdict(Counter)
    fei_months = defaultdict(Counter)
    for row in runtime["rows"]:
        require(len(row) == 6 and row[0] in months and all(map(string, row[1:5]))
                and positive(row[5]), "Invalid runtime group")
        month, fei, origin, code, disposition, count = row
        key = fei, origin, code, disposition
        require(key not in month_groups[month], "Duplicate full group key")
        month_groups[month][key] = count
        fei_months[fei][month] += count

    receipt_months = {item["month"]: item for item in member["months"]}
    require(len(receipt_months) == len(member["months"]) and set(receipt_months) == set(months) | set(runtime["unknown"]),
            "Member receipt period set differs")
    require(all(receipt_months[m]["upstreamReceiptState"] == "unknown" and receipt_months[m]["counts"] is None
                for m in runtime["unknown"]), "Unknown member month was promoted")
    for month, context in months.items():
        receipt = receipt_months[month]
        require(receipt["upstreamReceiptState"] == "upstream_hash_reported"
                and receipt["archive"]["sha256ReportedByUpstream"] == context["zipSha256"]
                and receipt["counts"]["manufacturerFeiSelectedLines"] == context["exact"]
                == sum(month_groups[month].values())
                and receipt["counts"]["manufacturerNameReviewLines"] == context["candidates"],
                "Runtime month does not reconcile to the archive receipt")
    marginal = {name: match_marginal(month_groups, upstream[table], label, index)
                for name, (table, label, index) in DIMENSIONS.items()}
    total = sum(item["exact"] for item in months.values())
    require(total == runtime["audit"]["exact"] == upstream["observed_confirmed_manufacturer_fei_line_rows"]
            == member["summary"]["upstreamArchiveScopedManufacturerFeiSelectedLines"]
            and all(m["occurrencesInThisProjection"] == total for m in marginal.values()),
            "Archive occurrence conservation failed")

    overlap = member["overlap"]
    first, second = overlap["months"]
    require(first != second and {first, second} <= set(months)
            and overlap["upstreamNameReviewLinesPerOccurrence"] == 0,
            "Unexpected repeated-member witness scope")
    bounded = overlap_bounds(month_groups[first], month_groups[second],
                             overlap["upstreamManufacturerFeiLinesPerOccurrence"])

    weekly = registry["registry"]
    listed_feis = weekly["knownCohort"]["listingIdsByFei"]
    require(len(fei_months) == weekly["knownFeisScreened"] == 10
            and len(listed_feis) == weekly["knownFeisWithFiledAddressMatches"] == 7
            and set(listed_feis) < set(fei_months) and all(map(positive, listed_feis.values()))
            and weekly["quarantined"] == 1,
            "Unexpected weekly listing and historical cohort relationship")
    not_listed = sorted(set(fei_months) - set(listed_feis))
    archive_month_union = set().union(*(set(fei_months[f]) for f in not_listed))
    return {
        "schemaVersion": 1,
        "tier": "reviewed-upstream; source-only exact aggregate comparison",
        "upstreamCommit": PIN,
        "inputPins": [{"role": k, "path": p, "bytes": n, "sha256": d}
                      for k, (p, n, d) in FILE_PINS.items()],
        "coverage": {"reviewedUpstreamMonths": len(months), "publisherListedMonths": len(listed),
                     "publisherMonthsWithoutReviewedWholeArchive": sorted(unresolved),
                     "independentOriginalArchiveObservedCount": None,
                     "filerArchiveObservedCount": None},
        "marginals": marginal,
        "fullRuntimeGroupBins": len(runtime["rows"]),
        "archiveScopedManufacturerOccurrences": total,
        "archiveScopedSeparateNameReviewOccurrences": sum(item["candidates"] for item in months.values()),
        "repeatedMemberConditionalBounds": {"months": [first, second], **bounded},
        "historicalFeisAbsentFromBoundedWeeklyListingProjection": {
            "weeklyPackagingDate": weekly["weeklyPackagingDate"],
            "weeklyQuarantineRows": weekly["quarantined"],
            "sumHistoricalOccurrences": sum(sum(fei_months[f].values()) for f in not_listed),
            "distinctArchiveMonthsWithAnyOfTheseFeis": len(archive_month_union),
            "feis": [{"fei": f, "historicalOccurrences": sum(fei_months[f].values()),
                      "distinctArchiveMonths": len(fei_months[f]),
                      "firstObservedArchiveMonth": min(fei_months[f]),
                      "lastObservedArchiveMonth": max(fei_months[f])} for f in not_listed],
        },
        "limitations": [
            "The three marginal views are exact re-aggregations of the same 13,239 occurrences, not additive.",
            "Publisher archive availability, archive metadata, and archived activity are distinct; missing months and filer counts remain unknown.",
            "Overlap bounds are conditional on immutable member equality and identical full grouping for its rows; no overlap allocation, per-line join, identity, origin determination, or unique shipment count is established.",
            "The current weekly listing projection is not the historical import universe or evidence that a manufacturer, facility or activity ceased.",
            "The receipt does not admit new FDA originals, line records, corporate roles, products, material links, or regulatory claims.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("upstream_summary", type=Path, help="Verified pinned public aggregate summary file, not original rows")
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", type=Path)
    mode.add_argument("--output", type=Path)
    args = p.parse_args()
    inputs = {role: input_bytes(role, (args.upstream_summary if role == "upstream" else ROOT / locator).read_bytes())
              for role, (locator, _, _) in FILE_PINS.items()}
    expected = json.dumps(reconcile(**inputs), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_text(encoding="utf-8") == expected, "Aggregate replay result differs from frozen receipt")
    else:
        args.output.write_text(expected, encoding="utf-8")


if __name__ == "__main__":
    main()
