"""Offline review of a distinct FDA refusal member with a fixed later filed identity scope."""
import argparse
import csv
from datetime import date
from hashlib import sha256
import importlib.util
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
import re
from zipfile import ZipFile

URL = ("https://www.accessdata.fda.gov/scripts/importrefusals/downloads/"
       "Import_Refusal_2007-2010.zip")
ZIP_BYTES = 5444528
ZIP_SHA = "50e5b988e5a9bef44087691232365e50ba67c2da55b9f45de706cb4ac40b988c"
MEMBER = "REFUSAL_ENTRY_2007_2010.csv"
CSV_BYTES = 14478610
CSV_SHA = "29ceed6b44ad36d5b0d987b9c666e8428b25ed03df19fd14656a4a895394f125"
CSV_CRC = "95dcd705"
YEARS = {2007: 16263, 2008: 16716, 2009: 16578, 2010: 18553}
UNUSABLE_FEI = {2007: 30, 2008: 69, 2009: 180, 2010: 177}
METHOD = Path(__file__).resolve().parents[1] / "g-2002-06-filed-fei" / "replay.py"
METHOD_SHA = "e5df9a9b6e154805c3b4dde9cf97ad37fc1bbc1506edeef0a7266bbe2ee54755"
spec = importlib.util.spec_from_file_location("filed_identity_match_2002_06", METHOD)
shared = importlib.util.module_from_spec(spec)
if sha256(METHOD.read_bytes()).hexdigest() != METHOD_SHA:
    raise ValueError("Reviewed earlier exact matching method changed")
spec.loader.exec_module(shared)


def original_member(raw):
    if len(raw) != ZIP_BYTES or sha256(raw).hexdigest() != ZIP_SHA:
        raise ValueError("Expected exact reviewed FDA ZIP")
    with ZipFile(BytesIO(raw)) as original:
        if sorted(original.namelist()) != ["ACT_SECTION_CHARGES.csv", MEMBER]:
            raise ValueError("Exact source member inventory changed")
        member = original.getinfo(MEMBER)
        if member.file_size != CSV_BYTES or f"{member.CRC:08x}" != CSV_CRC:
            raise ValueError("Exact source member length or CRC changed")
        body = original.read(member)
    if len(body) != CSV_BYTES or sha256(body).hexdigest() != CSV_SHA:
        raise ValueError("Exact refusal member bytes changed")
    return body


def action_date(value):
    pieces = re.fullmatch(r"(\d{1,2})-([A-Za-z]{3})-(07|08|09|10)", value.strip())
    if not pieces:
        raise ValueError("Wrong original refusal date format or range")
    day, month, year = pieces.groups()
    return date(2000 + int(year), shared.MONTHS.index(month.lower()) + 1, int(day))


def parse(raw):
    result = {year: dict(source_rows=0, unusable_fei=0, zero_fei=0, blank_fei=0,
                         other_unusable_fei=0, blank_name=0) for year in YEARS}
    checks = {fei: {year: dict.fromkeys(shared.COUNTERS, 0) for year in YEARS} for fei in shared.COHORT}
    reader = csv.DictReader(TextIOWrapper(BytesIO(raw), encoding="utf-8-sig", newline=""), strict=True)
    fields = reader.fieldnames
    if not fields or len(fields) != len(set(fields)) or not shared.REQUIRED <= set(fields):
        raise ValueError("Wrong original refusal CSV columns")
    keys, dates, controls = set(), set(), []
    for ordinal, row in enumerate(reader, 1):
        if None in row or any(v is None for v in row.values()):
            raise ValueError("Malformed original refusal CSV row")
        day = action_date(row[shared.DATE_FIELD])
        key = tuple(row[field].strip() for field in shared.KEY_FIELDS) + (day,)
        if not all(key[:3]) or key in keys:
            raise ValueError("Incomplete or duplicate source line key")
        keys.add(key)
        dates.add(day)
        counts = result[day.year]
        counts["source_rows"] += 1
        fei, label = [row[field].strip() for field in shared.SCREEN_FIELDS]
        usable = bool(re.fullmatch(r"[1-9][0-9]*", fei))
        if not usable:
            counts["unusable_fei"] += 1
            counts["zero_fei" if fei == "0" else "blank_fei" if not fei else "other_unusable_fei"] += 1
        if not label:
            counts["blank_name"] += 1
        one_hit = False
        for target, (name, _, _) in shared.COHORT.items():
            relation = shared.classify(fei, label, target, name)
            if relation:
                checks[target][day.year][relation] += 1
                one_hit = True
        if ordinal in (1, 598, 68110):
            controls.append({"data_row": ordinal, "physical_line_at_end": reader.line_num,
                             "refusal_date": day.isoformat(), "manufacturer_fei_usable": usable,
                             "manufacturer_name_nonblank": bool(label), "matches_any_screened_variant": one_hit})
    return result, checks, len(keys), min(dates, default=None), max(dates, default=None), controls


def replay(archive, filed):
    anchors = shared.filed_anchors(filed)
    years, checks, n, lo, hi, controls = parse(original_member(archive))
    if n != 68110 or (lo, hi) != (date(2007, 1, 3), date(2010, 12, 31)):
        raise ValueError("Original refusal totals or date limits changed")
    if {y: row["source_rows"] for y, row in years.items()} != YEARS or (
            {y: row["unusable_fei"] for y, row in years.items()} != UNUSABLE_FEI):
        raise ValueError("Original refusal year or FEI-completeness totals changed")
    sums = {k: sum(row[k] for row in years.values()) for k in next(iter(years.values()))}
    if sums != dict(source_rows=68110, unusable_fei=456, zero_fei=455, blank_fei=1,
                    other_unusable_fei=0, blank_name=0):
        raise ValueError("Original manufacturer-field completeness changed")
    expected = [(1, 2, "2007-02-08", True), (598, 599, "2010-08-23", False),
                (68110, 68111, "2010-10-14", True)]
    expected_controls = [
        {"data_row": ordinal, "physical_line_at_end": line, "refusal_date": day,
         "manufacturer_fei_usable": usable, "manufacturer_name_nonblank": True,
         "matches_any_screened_variant": False} for ordinal, line, day, usable in expected
    ]
    if controls != expected_controls:
        raise ValueError("Source structural controls changed")
    if any(v for by_year in checks.values() for result in by_year.values() for v in result.values()):
        raise ValueError("New exact or ambiguity candidate needs independent review")
    return {
        "schema": "fda-original-2007-10-two-filed-manufacturer-identity-screen-1",
        "archive": {"publisher": "U.S. Food and Drug Administration", "url": URL,
                    "zip_bytes": ZIP_BYTES, "zip_sha256": ZIP_SHA, "member": MEMBER,
                    "member_bytes": CSV_BYTES, "member_sha256": CSV_SHA, "member_crc32": CSV_CRC,
                    "earliest_refusal_date": lo.isoformat(), "latest_refusal_date": hi.isoformat()},
        "scope": {"evidence_jurisdiction": "US", "country_filter": None,
                  "manufacturer_fields": shared.SCREEN_FIELDS, "recorded_date_field": shared.DATE_FIELD,
                  "filed_anchor_sha256": shared.ANCHOR_SHA, "filed_anchor_member": "Registration.txt",
                  "filed_anchor_member_packaging_date": "2026-11-30",
                  "earlier_matching_method_sha256": METHOD_SHA,
                  "rule": "Exact FEI, full name with outer whitespace trimmed and name case ignored; no aliases"},
        "unique_source_lines": n, "field_coverage_by_refusal_year": years, "field_coverage_totals": sums,
        "target_results": [{**a, "results_by_refusal_year": checks[a["fei"]],
                            "historical_address_join": "not_evaluated_no_exact_pair"} for a in anchors],
        "noncohort_structural_controls": controls, "new_refusal_records": 0,
        "limits": ["Manufacturer FEI zero/blank does not identify or exclude a company",
                   "Later filed labels and address record keys do not establish historical identity or location",
                   "No new archive or shipment coverage, route, rate, operations, role or company-wide zero"],
    }


def encode(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", type=Path, required=True, help="Previously obtained exact FDA original")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with args.zip.open("rb") as source:
        raw = source.read(ZIP_BYTES + 1)
    args.output.write_bytes(encode(replay(raw, shared.ANCHOR.read_bytes())))


if __name__ == "__main__":
    main()
