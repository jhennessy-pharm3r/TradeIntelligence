"""Offline bounded replay of the retained FDA refusal member through 23 October 2026."""
import argparse
from collections import Counter
import csv
from datetime import date
from hashlib import sha256
import importlib.util
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
import re
from zipfile import ZipFile

URL = ("https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/"
       "Import_Refusal_2024-present.zip")
ZIP_BYTES = 6773157
ZIP_SHA = "3600b9473c27352272a1abb58593331681cda5f3bf6260fdd5438212e33b164a"
MEMBER = "REFUSAL_ENTRY_2024-Oct2026.csv"
CSV_BYTES = 21426294
CSV_SHA = "b05ff1b47ccd85b7f211c50c1aa92644625754dd69ec406180dd056c5970dbd5"
CSV_CRC = "87d108f3"
PACKAGED = (2026, 11, 5, 23, 30, 10)
FIRST, LAST = date(2024, 1, 2), date(2026, 10, 23)
EXPECTED_YEARS = {2024: 23356, 2025: 36450, 2026: 44147}
EXPECTED_MONTHS = {
    2024: (1626, 1454, 1930, 1863, 2104, 1981, 1848, 2096, 1943, 1686, 2072, 2753),
    2025: (3504, 1939, 2567, 2773, 3350, 2579, 3074, 3378, 3600, 3614, 3425, 2647),
    2026: (2475, 2477, 2586, 3466, 5491, 4086, 5572, 4325, 9620, 4049),
}
FIELDS = ("source_rows", "zero_fei", "blank_fei", "other_unusable_fei", "blank_name")
ROOT = Path(__file__).resolve().parents[1]
METHOD = ROOT / "g-2002-06-filed-fei" / "replay.py"
METHOD_SHA = "e5df9a9b6e154805c3b4dde9cf97ad37fc1bbc1506edeef0a7266bbe2ee54755"
COHORT_RECEIPT = ROOT / "g-2007-10-filed-fei" / "receipt.json"
COHORT_SHA = "7b8b8ae679c094d223fc2bd43228ca8f8255cd63d459a395d6ae6be65760785e"
CONTROL = ROOT / "c-historical-refusal" / "refusal-address-runtime.json"
CONTROL_SHA = "6f23c46245c3acc16a6a80ac0481dfeec78489f2972165d06787ccfe39a2dcd7"
CONTROL_ID = "fda-refusal-line-ca5a98fe036e92e7ea23"
CONTROL_DATE, CONTROL_ROW, CONTROL_LINE = "2026-04-21", 50318, 50319

if sha256(METHOD.read_bytes()).hexdigest() != METHOD_SHA:
    raise ValueError("Reviewed match method changed")
spec = importlib.util.spec_from_file_location("reviewed_exact_match", METHOD)
shared = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shared)


def verified_scope():
    receiver = COHORT_RECEIPT.read_bytes()
    if sha256(receiver).hexdigest() != COHORT_SHA:
        raise ValueError("Reviewed earlier cohort receipt changed")
    anchors = shared.filed_anchors(shared.ANCHOR.read_bytes())
    previous = json.loads(receiver)["target_results"]
    if len(previous) != len(anchors) or any(
            {k: prior[k] for k in current} != current for current, prior in zip(anchors, previous, strict=True)):
        raise ValueError("Later filed anchors no longer equal reviewed cohort")
    raw = CONTROL.read_bytes()
    if sha256(raw).hexdigest() != CONTROL_SHA:
        raise ValueError("Existing positive-control receipt changed")
    canonical = json.loads(raw)
    if canonical["source"] != {"group": "2024-present", "member": MEMBER, "url": URL, "sha256": ZIP_SHA}:
        raise ValueError("Existing positive control belongs to a different original")
    control = canonical["observation"]
    if (control["id"], control["date"], control["dataRecord"], control["physicalLine"]) != (
            CONTROL_ID, CONTROL_DATE, CONTROL_ROW, CONTROL_LINE) or control["fei"] in shared.COHORT:
        raise ValueError("Existing positive control has changed scope")
    return anchors, {"id": CONTROL_ID, "date": CONTROL_DATE, "dataRecord": CONTROL_ROW,
                     "physicalLine": CONTROL_LINE, "fei": control["fei"], "name": control["name"]}


def original_member(raw):
    if len(raw) != ZIP_BYTES or sha256(raw).hexdigest() != ZIP_SHA:
        raise ValueError("Expected exact previously acquired FDA ZIP, not a new rolling vintage")
    with ZipFile(BytesIO(raw)) as z:
        if sorted(z.namelist()) != ["ACT_SECTION_CHARGES.csv", MEMBER]:
            raise ValueError("Exact source member inventory changed")
        info = z.getinfo(MEMBER)
        if (info.file_size, f"{info.CRC:08x}", info.date_time) != (CSV_BYTES, CSV_CRC, PACKAGED):
            raise ValueError("Exact source member metadata changed")
        body = z.read(info)
    if len(body) != CSV_BYTES or sha256(body).hexdigest() != CSV_SHA:
        raise ValueError("Exact refusal member bytes changed")
    return body


def action_date(value):
    m = re.fullmatch(r"(\d{1,2})-([A-Za-z]{3})-(24|25|26)", value.strip())
    if not m:
        raise ValueError("Wrong original refusal date format")
    day, month, year = m.groups()
    result = date(2000 + int(year), shared.MONTHS.index(month.lower()) + 1, int(day))
    if not FIRST <= result <= LAST:
        raise ValueError("Refusal date outside fixed original bounds")
    return result


def parse(body, control):
    counts = {year: dict.fromkeys(FIELDS, 0) for year in EXPECTED_YEARS}
    checks = {fei: {year: dict.fromkeys(shared.COUNTERS, 0) for year in EXPECTED_YEARS}
              for fei in shared.COHORT}
    reader = csv.DictReader(TextIOWrapper(BytesIO(body), encoding="utf-8-sig", newline=""), strict=True)
    fields = reader.fieldnames
    if not fields or len(fields) != len(set(fields)) or not shared.REQUIRED <= set(fields):
        raise ValueError("Wrong original refusal CSV columns")
    keys, dates, months, control_reproduced = set(), set(), Counter(), False
    duplicate_keys = 0
    for ordinal, row in enumerate(reader, 1):
        if None in row or any(value is None for value in row.values()):
            raise ValueError("Malformed original refusal CSV row")
        day = action_date(row[shared.DATE_FIELD])
        bare_key = tuple(row[k].strip() for k in shared.KEY_FIELDS)
        if not all(bare_key[:3]):
            raise ValueError("Incomplete source line key")
        iso_day = day.isoformat()
        full_key = (*bare_key, iso_day)
        duplicate_keys += full_key in keys
        keys.add(full_key)
        dates.add(day)
        months[iso_day[:7]] += 1
        year = counts[day.year]
        year["source_rows"] += 1
        fei, name = [row[field].strip() for field in shared.SCREEN_FIELDS]
        if not re.fullmatch(r"[1-9][0-9]*", fei):
            year["zero_fei" if fei == "0" else "blank_fei" if not fei else "other_unusable_fei"] += 1
        if not name:
            year["blank_name"] += 1
        for target, (label, _, _) in shared.COHORT.items():
            relation = shared.classify(fei, name, target, label)
            if relation is not None:
                checks[target][day.year][relation] += 1
        if ordinal == control["dataRecord"]:
            opaque_id = "fda-refusal-line-" + sha256("|".join(full_key).encode()).hexdigest()[:20]
            if (opaque_id, iso_day, fei, name, reader.line_num) != (
                    control["id"], control["date"], control["fei"], control["name"], control["physicalLine"]):
                raise ValueError("Existing positive control did not match the exact original record")
            control_reproduced = True
    if duplicate_keys:
        raise ValueError("Duplicate source keys; reviewed no-duplicate result cannot be reused")
    return counts, checks, len(keys), duplicate_keys, min(dates, default=None), max(dates, default=None), months, control_reproduced


def checked_pairs(checks):
    if any(value for years in checks.values() for year in years.values() for value in year.values()):
        raise ValueError("New exact or ambiguity candidate needs independent review before publication")


def replay(raw):
    anchors, control = verified_scope()
    years, checks, n, duplicates, first, last, months, reproduced = parse(original_member(raw), control)
    checked_pairs(checks)
    if n != 103953 or (first, last) != (FIRST, LAST) or not reproduced:
        raise ValueError("Original key/date scope or existing positive control changed")
    expected_months = {f"{y}-{month:02d}": n for y, group in EXPECTED_MONTHS.items()
                       for month, n in enumerate(group, 1)}
    if months != expected_months or {y: r["source_rows"] for y, r in years.items()} != EXPECTED_YEARS:
        raise ValueError("Original refusal month or year totals changed")
    if any(row[k] for row in years.values() for k in FIELDS[1:]):
        raise ValueError("Original manufacturer-field completeness changed")
    return {
        "schema": "fda-original-2024-to-2026-10-fixed-two-filed-manufacturer-pairs-1",
        "archive": {"publisher": "U.S. Food and Drug Administration", "url": URL, "zip_bytes": ZIP_BYTES,
                    "zip_sha256": ZIP_SHA, "member": MEMBER, "member_bytes": CSV_BYTES,
                    "member_sha256": CSV_SHA, "member_crc32": CSV_CRC, "member_packaging_timestamp_unzoned": PACKAGED,
                    "earliest_refusal_date": first.isoformat(), "latest_refusal_date": last.isoformat()},
        "scope": {"evidence_jurisdiction": "US", "country_filter": None,
                  "recorded_date_field": shared.DATE_FIELD, "manufacturer_fields": shared.SCREEN_FIELDS,
                  "rule": "Exact FEI, full label with outer whitespace trimmed and name case ignored; no aliases",
                  "earlier_cohort_receipt_sha256": COHORT_SHA, "earlier_matching_method_sha256": METHOD_SHA,
                  "filed_anchor_receipt_sha256": shared.ANCHOR_SHA, "filed_anchor_member": "Registration.txt",
                  "filed_anchor_member_packaging_date": "2026-11-30"},
        "source_rows": n, "unique_source_line_keys": n, "duplicate_source_keys": duplicates,
        "unusable_fei_rows": sum(row[k] for row in years.values() for k in FIELDS[1:4]),
        "field_coverage_by_refusal_year": years, "source_rows_by_refusal_month": months,
        "target_results": [{**a, "results_by_refusal_year": checks[a["fei"]],
                            "historical_address_join": "not_evaluated_no_exact_pair"} for a in anchors],
        "control_only": {"existing_observation_id": CONTROL_ID, "refusal_date": CONTROL_DATE,
                         "data_row": CONTROL_ROW, "physical_line_at_end": CONTROL_LINE,
                         "earlier_receipt_sha256": CONTROL_SHA, "separate_from_cohort": True, "readmitted": False},
        "new_refusal_records": 0,
        "limits": ["Fixed archive through the last observed recorded date; neither current nor complete",
                   "Usable field format does not establish historical identity, address or operations",
                   "No new archive or shipment coverage, route, role, rate or company-wide absence"],
    }


def encode(obj):
    return (json.dumps(obj, indent=2, sort_keys=True) + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", type=Path, required=True, help="Previously acquired exact FDA ZIP")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with args.zip.open("rb") as source:
        raw = source.read(ZIP_BYTES + 1)
    args.output.write_bytes(encode(replay(raw)))


if __name__ == "__main__":
    main()
