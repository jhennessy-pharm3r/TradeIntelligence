"""Offline check of two exact FDA filed identities in the pinned 2002–2006 refusal CSV."""
import argparse
import csv
from datetime import date
from hashlib import sha256
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
import re
from zipfile import ZipFile

URL = ("https://www.accessdata.fda.gov/scripts/importrefusals/downloads/"
       "Import_Refusal_2002-2006.zip")
ZIP_BYTES = 7115257
ZIP_SHA = "443c6bdb027cee14e85ce57e5f78e765e05ead8c693bea332f6bb9587d46e2f2"
MEMBER = "REFUSAL_ENTRY_2002_2006.csv"
CSV_BYTES = 18980031
CSV_SHA = "febf742c57a64ea9dbbcc7e021459a47f0c940560c0a8cb6652e40a472d485ba"
CSV_CRC = "8b9dfd48"
ANCHOR = Path(__file__).resolve().parents[1] / "c-fda-identity" / "registration-identity-receipt.json"
ANCHOR_SHA = "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"
COHORT = {
    "2245451": ("DIAGNOSTICA STAGO, INC.", "US", 71),
    "3001573851": ("Diagnostica Stago - Gennevilliers", "FR", 29207),
}
EXPECTED_YEARS = {2002: 16989, 2003: 17611, 2004: 20262, 2005: 19763, 2006: 16786}
MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
KEY_FIELDS = ("ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID")
SCREEN_FIELDS = ("MFG_FIRM_FEI_NUM", "LGL_NAME")
DATE_FIELD = "REFUSAL_DATE"
REQUIRED = {*KEY_FIELDS, *SCREEN_FIELDS, DATE_FIELD}
COUNTERS = ("exact_pair", "same_fei_other_name", "same_name_other_fei", "same_name_no_usable_fei")


def member_bytes(raw):
    if len(raw) != ZIP_BYTES or sha256(raw).hexdigest() != ZIP_SHA:
        raise ValueError("Pinned original FDA archive bytes did not match")
    with ZipFile(BytesIO(raw)) as archive:
        if sorted(archive.namelist()) != ["ACT_SECTION_CHARGES.csv", MEMBER]:
            raise ValueError("Pinned source member inventory did not match")
        info = archive.getinfo(MEMBER)
        if info.file_size != CSV_BYTES or f"{info.CRC:08x}" != CSV_CRC:
            raise ValueError("Pinned source member length or CRC did not match")
        data = archive.read(info)
    if len(data) != CSV_BYTES or sha256(data).hexdigest() != CSV_SHA:
        raise ValueError("Pinned original FDA member bytes did not match")
    return data


def filed_anchors(raw):
    if sha256(raw).hexdigest() != ANCHOR_SHA:
        raise ValueError("Reviewed weekly FDA identity receipt did not match")
    receipt = json.loads(raw)
    primary = receipt["primary"]
    if (primary["member"], primary["member_packaging_timestamp_unzoned"][:3]) != (
            "Registration.txt", [2026, 11, 30]):
        raise ValueError("Wrong later filed-address anchor")
    records = []
    for fei, (name, country, locator) in COHORT.items():
        rows = [r for r in receipt["projection"]["rows"] if r["fei"] == fei]
        if len(rows) != 1:
            raise ValueError("Missing or nonunique later filed identity")
        r = rows[0]
        if (r["establishment_name_as_filed"], r["country"], r["address_type_as_filed"],
            r["logical_record_including_header"]) != (name, country, "F", locator) or not r["address_line_1"]:
            raise ValueError("Later filed record grain changed")
        records.append({"fei": fei, "name_as_filed": name, "address_country_as_filed": country,
                        "filed_address_logical_record_with_header": locator, "address_type_as_filed": "F"})
    return records


def classify(fei, name, wanted_fei, wanted_name):
    fei = fei.strip()
    same_name = name.strip().casefold() == wanted_name.casefold()
    if fei == wanted_fei:
        return COUNTERS[0] if same_name else COUNTERS[1]
    if same_name:
        return COUNTERS[2] if re.fullmatch(r"[1-9][0-9]*", fei) else COUNTERS[3]
    return None


def parse_date(raw):
    m = re.fullmatch(r"(\d{1,2})-([A-Za-z]{3})-(02|03|04|05|06)", raw.strip())
    if not m:
        raise ValueError("Wrong refusal date format or year")
    day, month, year = m.groups()
    return date(2000 + int(year), MONTHS.index(month.lower()) + 1, int(day))


def screen(raw):
    totals = dict.fromkeys(EXPECTED_YEARS, 0)
    counts = {fei: {y: dict.fromkeys(COUNTERS, 0) for y in totals} for fei in COHORT}
    reader = csv.DictReader(TextIOWrapper(BytesIO(raw), encoding="latin-1", newline=""), strict=True)
    header = reader.fieldnames
    if not header or len(header) != len(set(header)) or not REQUIRED <= set(header):
        raise ValueError("Unexpected original FDA refusal CSV columns")
    keys, dates = set(), set()
    for row in reader:
        if None in row or any(v is None for v in row.values()):
            raise ValueError("Incomplete original refusal record")
        day = parse_date(row[DATE_FIELD])
        key = tuple(row[field].strip() for field in KEY_FIELDS) + (day,)
        if not all(key[:3]) or key in keys:
            raise ValueError("Incomplete or duplicate original refusal line key")
        keys.add(key)
        dates.add(day)
        totals[day.year] += 1
        fei, name = (row[field] for field in SCREEN_FIELDS)
        for target, (target_name, _, _) in COHORT.items():
            hit = classify(fei, name, target, target_name)
            if hit:
                counts[target][day.year][hit] += 1
    return totals, counts, len(keys), min(dates, default=None), max(dates, default=None)


def replay(archive_raw, anchor_raw):
    anchors = filed_anchors(anchor_raw)
    totals, counts, key_count, lo, hi = screen(member_bytes(archive_raw))
    if totals != EXPECTED_YEARS or key_count != 91411 or (lo, hi) != (date(2002, 1, 1), date(2006, 12, 29)):
        raise ValueError("Pinned original source totals or dates changed")
    if any(n for by_year in counts.values() for years in by_year.values() for n in years.values()):
        raise ValueError("New exact or ambiguity candidate requires independent source review")
    return {
        "schema": "fda-original-2002-06-two-filed-manufacturer-identity-screen-1",
        "archive": {"publisher": "U.S. Food and Drug Administration", "url": URL, "zip_sha256": ZIP_SHA,
                    "zip_bytes": ZIP_BYTES, "member": MEMBER, "member_sha256": CSV_SHA,
                    "member_bytes": CSV_BYTES, "member_crc32": CSV_CRC,
                    "earliest_refusal_date": lo.isoformat(), "latest_refusal_date": hi.isoformat()},
        "scope": {"authority_jurisdiction": "US", "manufacturer_fields": SCREEN_FIELDS,
                  "recorded_refusal_date_field": DATE_FIELD, "country_filter": None,
                  "name_matching": "Exact full label with outer whitespace ignored and case-insensitive names only",
                  "filed_receipt_sha256": ANCHOR_SHA, "filed_member": "Registration.txt",
                  "filed_member_packaging_date": "2026-11-30"},
        "source_lines_by_refusal_year": totals, "unique_source_lines": key_count,
        "target_results": [{**a, "results_by_refusal_year": counts[a["fei"]],
                            "historical_address_join": "not_evaluated_no_exact_pair"} for a in anchors],
        "new_refusal_records": 0,
        "limits": ["One pinned original, not a change to the missing national ZIPs or Shipment Details",
                   "Later FDA filed names and address keys are not identity or site continuity",
                   "No alias, historical address, corporate, origin, role, shipment, rate, or company-wide inference"],
    }


def encode(receipt):
    return (json.dumps(receipt, sort_keys=True, indent=2) + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    with args.zip.open("rb") as stream:
        raw = stream.read(ZIP_BYTES + 1)
    args.output.write_bytes(encode(replay(raw, ANCHOR.read_bytes())))


if __name__ == "__main__":
    main()
