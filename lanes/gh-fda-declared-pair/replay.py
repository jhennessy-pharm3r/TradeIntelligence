"""Replay one exact date-scoped FDA declaration-file cross-check, never a shipment."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

HERE = Path(__file__).resolve().parent
UPSTREAM = "d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf"
INVENTORY = "data/stago/importer_relationships/normalized.json"
UPSTREAM_SHA = "d7cb94ac5d234b56e173d4d4fc3f4aae6c9c0f319d509e2ddae338b8e9370522"
FDA = "https://www.accessdata.fda.gov/premarket/ftparea/"
LAYOUT = ("https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/"
          "establishment-registration-and-medical-device-listing-files-download")
ARCHIVES = {
    "registration": ("Registration", "6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd",
                     ("REG_KEY", "FEI_NUMBER", "ADDRESS_TYPE_ID", "REGISTRATION_NUMBER", "NAME", "ISO_COUNTRY_CODE")),
    "manufacturer_report": ("Reg_Imp_ID_by_Manu", "b21bcab768593b6023213613e4dc13ed8a6ece564b443641d16cc9cf7b1e4480",
                            ("KEY_VAL", "IMPORTER_REG_KEY", "ESTABLISHMENT_REG_KEY")),
    "importer_report": ("Manu_ID_by_Imp", "0c8fd2bc3c892bc48c638d75e88dbae8a41205e135596c2827f519af0f1615c7",
                        ("IMP_MANU_ID", "REG_KEY", "MANUFACTURER_REG_KEY", "KEY_VAL")),
}
MANUFACTURER = ("79431", "3001573851")
IMPORTER = ("12815", "2245451")
FILE_ID = "1597742044"
ROLE_HEADINGS = {
    "manufacturer_report": "Registered Importers Identified by Manufacturer",
    "importer_report": "Manufacturers Identified by Importers",
}


def require(ok, why):
    if not ok:
        raise ValueError(why)


def sha(blob):
    return hashlib.sha256(blob).hexdigest()


def exact_digits(x):
    return isinstance(x, str) and re.fullmatch(r"[1-9][0-9]*", x) is not None


def verified_discovery(blob):
    require(sha(blob) == UPSTREAM_SHA, "Changed discovery pin")
    comparator = json.loads(blob)
    records = comparator["records"]
    keys = {(r["manufacturer_fei"], r["importer_fda_registration_key"]) for r in records}
    require(len(records) == len(keys) == 4 and (MANUFACTURER[1], IMPORTER[0]) in keys, "Changed candidate scope")
    return dict(commit=UPSTREAM, path=INVENTORY, sha256=UPSTREAM_SHA, candidate_pairs=len(keys),
                independently_scoped_pairs=1, other_pairs_unassessed=3, use="discovery keys only")


def consume(path, suffix, kind, visit):
    stem, fingerprint, required = ARCHIVES[kind]
    blob = (path / (stem + suffix + ".zip")).read_bytes()
    require(sha(blob) == fingerprint, f"Changed original FDA weekly archive: {kind}")
    member = stem + ".txt"
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        require(z.namelist() == [member], f"Unexpected FDA member inventory: {kind}")
        entry = z.getinfo(member)
        with io.TextIOWrapper(z.open(entry), encoding="cp1252", errors="replace", newline="") as f:
            reader = csv.DictReader(f, delimiter="|")
            require(set(required) <= set(reader.fieldnames or []), f"Changed source data layout: {kind}")
            n = 0
            for n, row in enumerate(reader, 1):
                visit(row, n + 1)
    return dict(kind=kind, url=FDA+stem+".zip", sha256=fingerprint, archive_bytes=len(blob), member=member,
                member_bytes=entry.file_size, member_crc32=f"{entry.CRC:08x}",
                member_packaging_timestamp_unzoned=list(entry.date_time), data_records_scanned=n)


def replay(path, suffix, discovery, reviewed_sites):
    expected = {MANUFACTURER[0]: MANUFACTURER[1], IMPORTER[0]: IMPORTER[1]}
    sites, agents = {}, set()
    role_rows = {k: {} for k in ROLE_HEADINGS}

    def registration(row, record):
        k, fei = row["REG_KEY"], row["FEI_NUMBER"]
        if k not in expected and fei not in expected.values():
            return
        require(expected.get(k) == fei, "Conflicting facility registration key or FEI")
        if row["ADDRESS_TYPE_ID"] == "U":
            agents.add(record)
            return
        require(row["ADDRESS_TYPE_ID"] == "F" and k not in sites, "Expected one exact facility-address row per key")
        site = dict(registration_key=k, fei=fei, registration_number_as_filed=row["REGISTRATION_NUMBER"],
                    establishment_name_as_filed=row["NAME"], filed_address_country=row["ISO_COUNTRY_CODE"],
                    address_type_as_filed="F", logical_record_including_header=record)
        require(all(isinstance(x, str) and x and "�" not in x for x in list(site.values())[:-1]), "Unreadable exact facility identity")
        sites[k] = site

    def relationship(row, record, kind):
        manufacturer_report = kind == "manufacturer_report"
        importer_column = "IMPORTER_REG_KEY" if manufacturer_report else "REG_KEY"
        manufacturer_column = "ESTABLISHMENT_REG_KEY" if manufacturer_report else "MANUFACTURER_REG_KEY"
        if row[importer_column] != IMPORTER[0] or row[manufacturer_column] != MANUFACTURER[0]:
            return
        key = row["KEY_VAL"]
        require(exact_digits(key) and key not in role_rows[kind], "Malformed or duplicate selected FDA FILE ID")
        result = dict(source_direction=kind, fda_file_id=key, logical_record_including_header=record)
        if not manufacturer_report:
            require(exact_digits(row["IMP_MANU_ID"]), "Invalid FDA importer-manufacturer row ID")
            result["source_row_id"] = row["IMP_MANU_ID"]
            require(all(x["source_row_id"] != result["source_row_id"] for x in role_rows[kind].values()),
                    "Duplicate importer-manufacturer row ID")
        role_rows[kind][key] = result

    sources = [consume(path, suffix, "registration", registration)]
    require(set(sites) == set(expected), "Missing exact weekly facility address")
    require(reviewed_sites["primary"]["sha256"] == sources[0]["sha256"], "Changed #36 facility archive anchor")
    for site in sites.values():
        anchor = [row for row in reviewed_sites["projection"]["rows"] if row["fei"] == site["fei"]]
        require(len(anchor) == 1, "Missing or ambiguous #36 facility anchor")
        row = anchor[0]
        require(all(site[k] == row[v] for k,v in {
            "fei":"fei", "registration_key":"registration_key", "registration_number_as_filed":"registration_number",
            "establishment_name_as_filed":"establishment_name_as_filed", "filed_address_country":"country",
            "address_type_as_filed":"address_type_as_filed", "logical_record_including_header":"logical_record_including_header"
        }.items()), "FDA identity differs from #36 facility-address observation")
    for kind in ROLE_HEADINGS:
        source = consume(path, suffix, kind, lambda row, record: relationship(row, record, kind))
        sources.append(dict(source, fda_layout_heading=ROLE_HEADINGS[kind]))
    dates = {tuple(src["member_packaging_timestamp_unzoned"][:3]) for src in sources}
    require(dates == {(2026, 11, 30)}, "Mixed/changed FDA archive packaging day")
    a,b = (role_rows[k].keys() for k in ROLE_HEADINGS)
    require(FILE_ID in a & b, "Exact control does not have both FDA reporting directions")
    return dict(schema_version="0.1", publisher="U.S. Food and Drug Administration", jurisdiction="US",
                layout_url=LAYOUT, retrieved_on="2026-12-01", weekly_member_packaging_date="2026-11-30",
                discovery=discovery, sources=sources,
                coverage=dict(unique_exact_facility_address_identities=len(sites), same_pair_agent_rows_excluded=len(agents),
                    manufacturer_report_rows=len(a), importer_report_rows=len(b), exact_common_file_ids=len(a&b),
                    distinct_pair_file_ids=len(a|b), manufacturer_report_only_file_ids=len(a-b),
                    importer_report_only_file_ids=len(b-a), admitted_relationship_observations=1,
                    admitted_role_source_rows=2, other_exact_pair_source_rows_not_admitted=len(a)+len(b)-2),
                observation=dict(grain="one exact pair and FDA FILE ID in two directed role files of one weekly FDA snapshot",
                    fda_file_id=FILE_ID, manufacturer_as_filed=sites[MANUFACTURER[0]], importer_as_filed=sites[IMPORTER[0]],
                    reports=[role_rows[k][FILE_ID] for k in ROLE_HEADINGS],
                    role_effective_start=None, role_effective_end=None))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream", required=True, help="Local read-only ImportDemo Git checkout")
    p.add_argument("--archives", type=Path, required=True)
    p.add_argument("--suffix", default="")
    args = p.parse_args()
    raw = subprocess.check_output(["git","-C",args.upstream,"show",UPSTREAM+":"+INVENTORY])
    c = json.loads((HERE.parent/"c-fda-identity"/"registration-identity-receipt.json").read_text())
    result = replay(args.archives, args.suffix, verified_discovery(raw), c)
    require(result == json.loads((HERE/"receipt.json").read_text()), "Admitted FDA source-only replay differs")
    print(json.dumps(result["coverage"], indent=2))


if __name__ == "__main__":
    main()
