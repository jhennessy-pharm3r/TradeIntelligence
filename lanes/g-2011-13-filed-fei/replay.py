"""Replay one exact public FDA refusal archive for two independently filed identity pairs."""
import argparse
import csv
from datetime import date
from hashlib import sha256
from io import BytesIO, TextIOWrapper
import json
from pathlib import Path
import re
from zipfile import ZipFile

FDA_ZIP = ("https://www.accessdata.fda.gov/scripts/importrefusals/downloads/"
           "Import_Refusal_2011-2013.zip")
ZIP_SIZE = 6584413
ZIP_SHA = "5fa927c5e8702772b4584495c75685081f58175697f705e49e90539a01f05638"
MEMBER = "REFUSAL_ENTRY_2011_2013.csv"
MEMBER_SIZE = 26278822
MEMBER_SHA = "baa87cd79546f5f2120e0c79a209ade9c8e67f5f00b29b83ba64c50ed7afe677"
MEMBER_CRC = "251dadc5"
SOURCE_COUNTS = {2011: 84752, 2012: 23413, 2013: 21474}
FILED = Path(__file__).resolve().parents[1] / "c-fda-identity" / "registration-identity-receipt.json"
FILED_SHA = "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"
SCOPE = {
    "3001573851": ("Diagnostica Stago - Gennevilliers", "FR", 29207),
    "3003943960": ("TCOAG DEUTSCHLAND GMBH", "DE", 1413),
}
CONTROL_ID = "fda-refusal-line-ee838b169652dd678ca0"
CONTROL_LOCATOR = f"{MEMBER}, data row 97576 (line 97577 at end of record)"
CONTROL_FEI = "3003565434"
CONTROL_NAME = "Diagnostica Stago - Taverny Site"
CONTROL_DATE = "2012-07-13"
KEY_FIELDS = ("ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID")
REQUIRED = {*KEY_FIELDS, "MFG_FIRM_FEI_NUM", "LGL_NAME", "REFUSAL_DATE"}
MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
KINDS = ("exact_fei_name", "same_fei_different_name", "same_name_different_fei",
         "same_name_no_usable_fei")


def digest(raw):
    return sha256(raw).hexdigest()


def normalize_name(value):
    return value.strip().casefold()


def relation(fei, name, wanted_fei, wanted_name):
    same_name = normalize_name(name) == normalize_name(wanted_name)
    same_fei = fei.strip() == wanted_fei
    if same_fei and same_name:
        return KINDS[0]
    if same_fei:
        return KINDS[1]
    if same_name:
        return KINDS[2] if re.fullmatch(r"[1-9][0-9]*", fei.strip()) else KINDS[3]
    return None


def action_date(raw):
    matched = re.fullmatch(r"(\d{1,2})-([A-Za-z]{3})-(11|12|13)", raw.strip())
    if not matched:
        raise ValueError("Wrong refusal-date shape or year")
    day, month, year = matched.groups()
    return date(2000 + int(year), MONTHS.index(month.lower()) + 1, int(day))


def filed_scope(raw):
    if digest(raw) != FILED_SHA:
        raise ValueError("Reviewed FDA facility identity receipt changed")
    value = json.loads(raw)
    archive = value["primary"]
    if (archive["member"], archive["member_packaging_timestamp_unzoned"][:3]) != (
            "Registration.txt", [2026, 11, 30]):
        raise ValueError("Wrong FDA filed-address source or packaging date")
    result = []
    for fei, (name, country, locator) in SCOPE.items():
        rows = [row for row in value["projection"]["rows"] if row["fei"] == fei]
        if len(rows) != 1:
            raise ValueError("Missing or ambiguous filed facility identity")
        row = rows[0]
        if (row["establishment_name_as_filed"], row["country"],
            row["logical_record_including_header"], row["address_type_as_filed"]) != (
                name, country, locator, "F") or not row["address_line_1"]:
            raise ValueError("Filed anchor changed")
        result.append({"fei": fei, "name_as_filed": name, "country_as_filed": country,
                       "address_type_as_filed": "F", "registration_logical_record_with_header": locator})
    return result


def scan_member(raw):
    counts = dict.fromkeys(SOURCE_COUNTS, 0)
    matched = {fei: {str(y): {key: 0 for key in KINDS} for y in counts} for fei in SCOPE}
    reader = csv.DictReader(TextIOWrapper(BytesIO(raw), encoding="utf-8-sig", newline=""), strict=True)
    if not reader.fieldnames or len(set(reader.fieldnames)) != len(reader.fieldnames) or not (
            REQUIRED <= set(reader.fieldnames)):
        raise ValueError("Expected unique FDA refusal column names")
    key_set, controls = set(), []
    oldest, newest = None, None
    for ordinal, row in enumerate(reader, 1):
        if None in row or any(row[k] is None for k in REQUIRED):
            raise ValueError("Malformed scope row")
        day = action_date(row["REFUSAL_DATE"])
        oldest = day if oldest is None else min(day, oldest)
        newest = day if newest is None else max(day, newest)
        key = tuple(row[k].strip() for k in KEY_FIELDS) + (day.isoformat(),)
        if not all(key[:3]) or key in key_set:
            raise ValueError("Incomplete or duplicated FDA refusal line key")
        key_set.add(key)
        counts[day.year] += 1
        fei, name = row["MFG_FIRM_FEI_NUM"], row["LGL_NAME"]
        for target, (filed_name, _, _) in SCOPE.items():
            kind = relation(fei, name, target, filed_name)
            if kind:
                matched[target][str(day.year)][kind] += 1
        if relation(fei, name, CONTROL_FEI, CONTROL_NAME) == KINDS[0]:
            computed_id = "fda-refusal-line-" + digest("|".join(key).encode())[:20]
            controls.append((computed_id, day.isoformat(), ordinal, reader.line_num))
    return counts, matched, controls, oldest, newest


def build(raw, anchor_raw):
    scope = filed_scope(anchor_raw)
    if len(raw) != ZIP_SIZE or digest(raw) != ZIP_SHA:
        raise ValueError("Pinned FDA ZIP byte length or digest mismatch")
    with ZipFile(BytesIO(raw)) as archive:
        names = archive.namelist()
        if names.count(MEMBER) != 1 or sorted(names) != ["ACT_SECTION_CHARGES.csv", MEMBER]:
            raise ValueError("Unexpected archive inventory")
        member = archive.getinfo(MEMBER)
        if member.file_size != MEMBER_SIZE or f"{member.CRC:08x}" != MEMBER_CRC:
            raise ValueError("Wrong refusal member length or CRC")
        body = archive.read(member)
    if len(body) != MEMBER_SIZE or digest(body) != MEMBER_SHA:
        raise ValueError("Wrong original refusal CSV member digest")
    counts, matches, controls, oldest, newest = scan_member(body)
    if (counts != SOURCE_COUNTS or oldest is None or newest is None or
            (oldest.isoformat(), newest.isoformat()) != ("2011-01-03", "2013-12-31")):
        raise ValueError("Official record counts or date extent did not reconcile")
    if controls != [(CONTROL_ID, CONTROL_DATE, 97576, 97577)]:
        raise ValueError("Known already-published control did not reconcile")
    # This checked receipt admits only scoped absence and no new refusal or address.
    if any(n for years in matches.values() for row in years.values() for n in row.values()):
        raise ValueError("A target or ambiguity candidate requires separate source review")
    return {
        "schema": "fda-2011-2013-original-refusal-filed-fei-screen-1",
        "archive": {"publisher": "U.S. Food and Drug Administration", "url": FDA_ZIP,
                    "bytes": ZIP_SIZE, "sha256": ZIP_SHA, "member": MEMBER, "member_bytes": MEMBER_SIZE,
                    "member_crc32": MEMBER_CRC, "member_sha256": MEMBER_SHA,
                    "source_date_first": oldest.isoformat(), "source_date_last": newest.isoformat()},
        "scope": {"jurisdiction": "US", "fields": ["MFG_FIRM_FEI_NUM", "LGL_NAME"],
                  "year_field": "REFUSAL_DATE", "filed_address_receipt_sha256": FILED_SHA,
                  "filed_address_member": "Registration.txt", "filed_address_member_packaging_date": "2026-11-30",
                  "rules": "Exact FEI and full displayed name after trimming outer whitespace; only names are case-insensitive. No country filter or aliases."},
        "source_rows_by_refusal_year": counts, "source_rows_total": sum(counts.values()),
        "unique_source_keys": sum(counts.values()), "rejected_source_rows": 0,
        "target_results": [{**target, "report_rows_by_refusal_year": matches[target["fei"]],
                            "historical_refusal_address_join": "not_evaluated_no_exact_pair"}
                           for target in scope],
        "control_only": {"existing_claim_id": CONTROL_ID, "refusal_date": CONTROL_DATE,
                         "data_row": 97576, "physical_line_at_end": 97577,
                         "locator": CONTROL_LOCATOR, "readmitted": False},
        "new_refusal_observations": 0,
        "limits": [
            "One exact original archive member and two scoped later filed identity pairs only",
            "The 2026 weekly FDA address filing does not show what name, role or address applied in 2011–2013",
            "No shipment, origin, operations, exact historical site, customs importer, rate, or company-wide zero",
            "2014–2018 and 2019–2023 originals, other groups and Shipment Details are outside this replay",
        ],
    }


def encode(value):
    return (json.dumps(value, indent=2, sort_keys=True) + "\n").encode()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--zip", type=Path, required=True, help="Exact previously acquired FDA original ZIP")
    ap.add_argument("--output", type=Path, required=True)
    args = ap.parse_args()
    with args.zip.open("rb") as f:
        raw = f.read(ZIP_SIZE + 1)
    args.output.write_bytes(encode(build(raw, FILED.read_bytes())))


if __name__ == "__main__":
    main()
