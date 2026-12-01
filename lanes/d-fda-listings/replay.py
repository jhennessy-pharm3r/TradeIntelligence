"""Reproduce the bounded ordinary-equipment evidence from original FDA weekly ZIPs."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

HERE = Path(__file__).resolve().parent
RECEIPT = HERE / "receipt.json"
C_RECEIPT = HERE.parent / "c-fda-identity" / "registration-identity-receipt.json"
FDA = "https://www.accessdata.fda.gov/premarket/ftparea/"
LAYOUT = ("https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/"
          "establishment-registration-and-medical-device-listing-files-download")
ARCHIVES = {
    "registration": ("Registration", "6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd", ("REG_KEY", "FEI_NUMBER", "ADDRESS_TYPE_ID")),
    "listing": ("registration_listing", "a1f858ff7b5d155c2cf1d5182f83a6d23b906a616f933aa1142e9688c2c12a2d", ("REGISTRATION_LISTING_ID", "REG_KEY", "KEY_VAL")),
    "code": ("Listing_PCD", "ddce2cca4931cd576a113b1c99f5a0b730dba89c7d62879d369ec2c2479fdbff", ("key_val", "PRODUCT_CODE")),
    "name": ("Listing_Proprietary_Name", "c0d406095edf807d4891f2e635ed1fad4b71ec31d65a9bf1a5930def65536d0e", ("LISTING_PROP_NAME_ID", "key_val", "PROPRIETARY_NAME")),
}
FEI = "2245451"
REG_KEY = "12815"
CODE = "JPA"
# Individually reviewed ordinary instrument listings only. No supporting full rows or other names are published.
ELIGIBLE = frozenset({"721892", "722075", "722082", "722091", "722093", "722097",
                      "722142", "722148", "722149", "722151", "847001", "1023619"})


def check(ok, message):
    if not ok:
        raise ValueError(message)


def file_id(raw, *, proprietary=False):
    # FDA's Proprietary Name export adds a literal ".0" to numeric keys.
    # Never convert via float (leading zeros, exponent, rounding or digit loss).
    pattern = r"([1-9][0-9]*)(?:\.0)?" if proprietary else r"([1-9][0-9]*)"
    match = re.fullmatch(pattern, raw)
    return match.group(1) if match else None


def unique_match(store, key, value, label):
    check(key not in store, f"Duplicate {label} key")
    store[key] = value


def consume(folder, suffix, kind, visit):
    prefix, digest, fields = ARCHIVES[kind]
    blob = (folder / f"{prefix}{suffix}.zip").read_bytes()
    check(hashlib.sha256(blob).hexdigest() == digest, f"Changed original FDA vintage: {kind}")
    member = prefix + ".txt"
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        check(z.namelist() == [member], f"Unexpected FDA archive members: {kind}")
        info = z.getinfo(member)
        with io.TextIOWrapper(z.open(info), encoding="cp1252", errors="replace", newline="") as f:
            reader = csv.DictReader(f, delimiter="|")
            check(set(fields) <= set(reader.fieldnames or []), f"Changed FDA schema: {kind}")
            count = 0
            for count, row in enumerate(reader, 1):
                visit(row, count + 1)
    return dict(kind=kind, url=FDA + prefix + ".zip", sha256=digest, archive_bytes=len(blob),
                member=member, member_bytes=info.file_size, member_crc32=f"{info.CRC:08x}",
                member_packaging_timestamp_unzoned=list(info.date_time), data_records=count)


def replay(folder, suffix, facility_receipt):
    anchor = [row for row in facility_receipt["projection"]["rows"] if row["fei"] == FEI]
    check(len(anchor) == 1 and anchor[0]["address_type_as_filed"] == "F"
          and anchor[0]["registration_key"] == REG_KEY and anchor[0]["country"] == "US"
          and facility_receipt["primary"]["sha256"] == ARCHIVES["registration"][1],
          "Changed verified C anchor")
    sites = {}

    def registration(row, n):
        if row["ADDRESS_TYPE_ID"] != "F" or (row["FEI_NUMBER"] != FEI and row["REG_KEY"] != REG_KEY):
            return
        check(row["FEI_NUMBER"] == FEI and row["REG_KEY"] == REG_KEY, "Ambiguous exact facility registration join")
        unique_match(sites, REG_KEY, n, "FDA facility")

    sources = [consume(folder, suffix, "registration", registration)]
    check(sites == {REG_KEY: anchor[0]["logical_record_including_header"]}, "FDA facility locator mismatch")
    registrations = {}
    ids = set()

    def listing(row, n):
        if row["REG_KEY"] != REG_KEY:
            return
        lid, key = file_id(row["REGISTRATION_LISTING_ID"]), file_id(row["KEY_VAL"])
        check(lid and key and lid not in ids, "Invalid/duplicate selected FDA registration-listing ID")
        unique_match(registrations, key, (lid, n), "selected FDA FILE ID")
        ids.add(lid)

    sources.append(consume(folder, suffix, "listing", listing))
    codes = {}

    def code(row, n):
        key = file_id(row["key_val"])
        if key not in registrations:
            return
        check(re.fullmatch(r"[A-Z]{3}", row["PRODUCT_CODE"]), "Invalid selected FDA product code")
        unique_match(codes.setdefault(key, {}), row["PRODUCT_CODE"], n, "selected FDA FILE ID/product-code pair")

    sources.append(consume(folder, suffix, "code", code))
    code_scope = {key for key, value in codes.items() if CODE in value}
    selected = {key for key in code_scope if registrations[key][0] in ELIGIBLE}
    check({registrations[key][0] for key in selected} == ELIGIBLE
          and all(set(codes[k]) == {CODE} for k in selected),
          "An admitted ordinary equipment key is unresolved or no longer uniquely classed in this snapshot")
    names = {key: [] for key in selected}
    name_ids = set()

    def name(row, n):
        key = file_id(row["key_val"], proprietary=True)
        if key not in selected:
            return
        name_id, value = file_id(row["LISTING_PROP_NAME_ID"]), row["PROPRIETARY_NAME"]
        check(name_id and name_id not in name_ids and value and "�" not in value and len(value) <= 100
              and all(ch.isprintable() for ch in value), "Invalid/duplicate selected proprietary-name row")
        names[key].append(dict(proprietary_name_id=name_id, raw_file_id=row["key_val"], name_as_filed=value, record=n))
        name_ids.add(name_id)

    sources.append(consume(folder, suffix, "name", name))
    check(all(names.values()), "Missing admitted proprietary name")
    check(len({tuple(src["member_packaging_timestamp_unzoned"][:3]) for src in sources}) == 1, "Mixed weekly packaging dates")
    rows = [
        dict(listing_id=registrations[key][0], file_id=key, listing_record=registrations[key][1],
             product_code=CODE, code_record=codes[key][CODE], proprietary_names=names[key])
        for key in sorted(selected, key=lambda key: int(registrations[key][0]))
    ]
    summary = dict(facility_listing_links=len(registrations), exact_code_joins=len(codes),
                   unresolved_code_joins=len(registrations.keys()-codes.keys()),
                   fda_product_code_rows=sum(map(len, codes.values())),
                   listings_with_multiple_codes=sum(len(value) > 1 for value in codes.values()),
                   listings_with_selected_code=len(code_scope), other_code_out_of_scope=len(codes.keys()-code_scope),
                   same_code_out_of_scope=len(code_scope-selected), published_listing_records=len(rows),
                   published_proprietary_name_observations=len(name_ids),
                   distinct_proprietary_name_strings=len({n["name_as_filed"] for values in names.values() for n in values}))
    check(summary["other_code_out_of_scope"] + summary["same_code_out_of_scope"] +
          summary["unresolved_code_joins"] + len(rows) == len(registrations), "Coverage does not reconcile")
    return dict(schema_version="1.0", retrieved_on="2026-12-01", jurisdiction="US FDA",
                layout_url=LAYOUT, scope=dict(fei=FEI, registration_key=REG_KEY, product_code=CODE,
                establishment_name_as_filed=anchor[0]["establishment_name_as_filed"],
                facility_address_record=sites[REG_KEY]), coverage=summary, sources=sources, listings=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--suffix", default="", help="Optional local suffix, e.g. .2 in Registration.2.zip")
    args = parser.parse_args()
    output = replay(args.archives, args.suffix, json.loads(C_RECEIPT.read_text()))
    check(output == json.loads(RECEIPT.read_text()), "Admitted evidence replay mismatch")
    print(json.dumps(output["coverage"], indent=2))


if __name__ == "__main__":
    main()
