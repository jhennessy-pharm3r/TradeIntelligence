#!/usr/bin/env python3
"""Local-only coverage validation for separately obtained FDA Imports Entry UI receipts.

This tool does not query FDA, access an export, parse entry records, or accept
entity/ownership claims. FDA dashboard Submission Date is not ZIP archive
membership. Use it to account for authorized bounded query windows only.
"""
import argparse
import calendar
import datetime as dt
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASELINE = ROOT / "docs/audits/data-consolidation-baseline-2026-12-03.json"
SOURCE = "https://datadashboard.fda.gov/oii/cd/impentry-table.htm"
ROLES = ("manufacturer", "filer")
CAP = 10_000
RECEIPT_KINDS = {"unavailable", "capped", "reviewed"}
RECEIPT_FIELDS = {
    "role", "fei", "start", "end", "attemptedAtUtc", "state",
    "displayedCount", "exportedCount", "witnessSha256", "exportSha256",
}
HASH = re.compile(r"[0-9a-f]{64}")
UTC = re.compile(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z")


def cohort():
    history = json.loads(BASELINE.read_text(encoding="utf-8"))["history"]
    result = {
        x["fei"]: tier
        for tier, records in (("selected-FEI", history["exactFeis"]),
                              ("identity-review-FEI", history["candidateFeis"]))
        for x in records
    }
    if len(result) != 40 or Counter(result.values()) != {"selected-FEI": 10, "identity-review-FEI": 30}:
        raise ValueError("Selected/candidate baseline changed")
    return result


def interval(month):
    if not re.fullmatch(r"\d{4}-\d{2}", month):
        raise ValueError("Expected YYYY-MM")
    year, numeric = map(int, month.split("-"))
    return dt.date(year, numeric, 1), dt.date(year, numeric, calendar.monthrange(year, numeric)[1])


def count(value):
    return type(value) is int and value >= 0


def sha(value):
    return isinstance(value, str) and HASH.fullmatch(value) is not None


def utc(value):
    return isinstance(value, str) and UTC.fullmatch(value) and dt.datetime.fromisoformat(value).utcoffset() == dt.timedelta(0)


def day(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError("Expected exact ISO date")
    return dt.date.fromisoformat(value)


def reviewed_result(record):
    displayed, exported = record["displayedCount"], record["exportedCount"]
    if not (count(displayed) and 0 <= displayed < CAP):
        raise ValueError("Reviewed requires an exact visible count below the export cap")
    if displayed == 0:
        if exported is not None or record["exportSha256"] is not None:
            raise ValueError("Confirmed zero requires the executed-result witness, not an empty export")
        return "verified-query-zero"
    if not count(exported) or exported != displayed or not sha(record["exportSha256"]):
        raise ValueError("Nonzero reviewed window requires matching export count and digest")
    return "verified-query-export"


def classify(record):
    if not isinstance(record, dict) or set(record) != RECEIPT_FIELDS or record["state"] not in RECEIPT_KINDS:
        raise ValueError("Unexpected receipt fields or state")
    if not utc(record["attemptedAtUtc"]):
        raise ValueError("UTC attempt time required")
    if not sha(record["witnessSha256"]):
        raise ValueError("Exact retained witness digest required")
    if record["state"] == "reviewed":
        return reviewed_result(record)
    if record["exportedCount"] is not None or record["exportSha256"] is not None:
        raise ValueError("Held windows cannot supply admitted export counts")
    if record["state"] == "capped":
        displayed = record["displayedCount"]
        if displayed is not None and (not count(displayed) or displayed < CAP):
            raise ValueError("Capped receipts need unknown or at least cap-sized result")
    elif record["displayedCount"] is not None:
        raise ValueError("Unavailable windows cannot supply display counts")
    return "held-" + record["state"]


def reconcile(month, receipts):
    start, end = interval(month)
    days = (end - start).days + 1
    registry = cohort()
    windows = defaultdict(list)
    if not isinstance(receipts, list):
        raise ValueError("Expected receipt list")
    for record in receipts:
        result = classify(record)
        role, fei = record["role"], record["fei"]
        if role not in ROLES or fei not in registry:
            raise ValueError("Unknown role or exact FEI")
        lo, hi = day(record["start"]), day(record["end"])
        if not start <= lo <= hi <= end:
            raise ValueError("Window outside selected submission month")
        windows[role, fei].append((lo, hi, result, record))

    coverage = []
    summary = Counter()
    for role in ROLES:
        for fei, tier in sorted(registry.items()):
            w = sorted(windows[role, fei], key=lambda e: (e[0], e[1]))
            for earlier, later in zip(w, w[1:]):
                if earlier[1] >= later[0]:
                    raise ValueError("Overlapping or duplicate windows")
            verified_days = sum((hi-lo).days+1 for lo, hi, result, _ in w if result.startswith("verified-"))
            attempted_days = sum((hi-lo).days+1 for lo, hi, _, _ in w)
            state = ("covered-for-query" if verified_days == days else
                     "partially-covered-for-query" if verified_days else
                     "attempted-unresolved" if w else "unsearched")
            summary[(role, tier, state)] += 1
            coverage.append({
                "role": role, "fei": fei, "identityTier": tier, "state": state,
                "verifiedDays": verified_days, "heldDays": attempted_days - verified_days,
                "unsearchedDays": days - attempted_days,
                "observedQueryRows": sum(r["displayedCount"] for _, _, k, r in w if k.startswith("verified-")) if verified_days else None,
                "windows": [{**record, "disposition": result} for _, _, result, record in w],
            })
    return {
        "schemaVersion": 1,
        "source": SOURCE,
        "submissionMonth": month,
        "monthStart": start.isoformat(),
        "monthEnd": end.isoformat(),
        "exportCap": CAP,
        "summary": [{"role": role, "identityTier": tier, "state": state, "feiRolePairs": n}
                    for (role, tier, state), n in sorted(summary.items())],
        "coverage": coverage,
        "limitations": [
            "Navigation aid and aggregate query receipts only. No FDA request was made by this tool.",
            "Submission Date coverage is not monthly Shipment Details ZIP coverage.",
            "FEI and role are scoped to the displayed query; candidates do not establish group membership.",
            "Do not sum results across roles or FEIs into a shipment count.",
            "A null count means no verified query observation, not zero.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("submission_month")
    p.add_argument("--receipts", type=Path, help="Local reviewed aggregate JSON; omit for the unsearched matrix")
    p.add_argument("--output", type=Path, required=True)
    a = p.parse_args()
    receipts = json.loads(a.receipts.read_text(encoding="utf-8")) if a.receipts else []
    result = reconcile(a.submission_month, receipts)
    a.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
