"""Replay a bounded screening of three FDA address records against EPA FRS."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import zipfile

# The official source artifacts are deliberately not part of the public repository.
TABLES = {
    "NJ": (92858501, "ec63501b4b240083006c4628138ebd86d6299ac4ba8a50037f53fc14465c98dc",
           (150880985, "0d5f0974"), (27771962, "08ec63c2")),
    "NC": (28961315, "85da4c6d1ba033aee120e34fb6c759f65c6531f7fc359f808d6e336f889d1e82",
           (50309513, "d0723075"), (9900716, "0e1b778a")),
}
FDA_RECEIPT_SHA = "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"
COHORT = {"2245451": "DIAGNOSTICA STAGO", "3004737529": "DSRV", "3014240198": "HEMOSONICS"}


def digest(path):
    with open(path, "rb") as raw:
        return hashlib.file_digest(raw, "sha256").hexdigest()


def tokens(*parts):
    return re.findall(r"[A-Z0-9]+", " ".join(parts).upper())


def name_candidate(name, key):
    text = " " + " ".join(tokens(name)) + " "
    return f" {key} " in text


def street_address(line, supplemental=""):
    labels = {"DRIVE": "DR", "ROAD": "RD", "STE": "SUITE"}
    return tuple(labels.get(word, word) for word in tokens(line, supplemental))


def table(archive, member, metadata, required):
    entry = archive.getinfo(member)
    if archive.namelist().count(member) != 1 or (
        entry.file_size, f"{entry.CRC:08x}"
    ) != metadata:
        raise ValueError(f"Wrong ZIP member identity: {member}")
    with io.TextIOWrapper(archive.open(entry), encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, strict=True)
        names = reader.fieldnames or []
        if len(names) != len(set(names)) or not required.issubset(names):
            raise ValueError(f"Wrong CSV header: {member}")
        for index, row in enumerate(reader, 1):
            if None in row or None in row.values() or not re.fullmatch(r"\d{12}", row["REGISTRY_ID"]):
                raise ValueError(f"Invalid CSV record: {member}:{index}")
            yield index, row


def shared_street(candidate, row):
    filed = street_address(candidate["address_line_1"], candidate["address_line_2"])
    reported = street_address(row["LOCATION_ADDRESS"], row["SUPPLEMENTAL_LOCATION"])
    filed_street = filed[:filed.index("SUITE")] if "SUITE" in filed else filed
    # The street-only check deliberately retains different/missing suites and city/ZIP
    # as discovery candidates, but the resulting matches are not identity joins.
    if row["STATE_CODE"] != candidate["state_as_filed"] or reported[:len(filed_street)] != filed_street:
        return None
    if len(reported) != len(filed_street) and reported[len(filed_street)] != "SUITE":
        return None
    return (
        "same_printed_address_tokens" if reported == filed
        and tokens(row["CITY_NAME"]) == tokens(candidate["locality_as_filed"])
        and row["POSTAL_CODE"] == candidate["zip_as_filed"]
        else "different_or_incomplete_locality_postal_or_suite"
    )


def screen(fda, archives):
    if digest(fda) != FDA_RECEIPT_SHA:
        raise ValueError("Use the exact FDA facility-address receipt")
    inputs = json.loads(fda.read_text(encoding="utf-8"))["projection"]["rows"]
    candidates = {row["fei"]: row for row in inputs if row["country"] == "US"}
    if set(candidates) != set(COHORT) or any(x["address_type_as_filed"] != "F" for x in candidates.values()):
        raise ValueError("Unrecognized FDA address cohort")
    out = {fei: {"state": row["state_as_filed"], "primary_name_candidates": [],
                 "alternate_name_candidates": [], "shared_street_candidates": []}
           for fei, row in sorted(candidates.items())}
    files = {}
    for state, (size, sha, facility, alias) in TABLES.items():
        path = archives / f"state_combined_{state.lower()}.zip"
        if path.stat().st_size != size or digest(path) != sha:
            raise ValueError(f"Wrong vintage or incomplete {state} ZIP")
        scope = [key for key, row in candidates.items() if row["state_as_filed"] == state]
        files[state] = {"bytes": size, "sha256": sha, "tables": {}}
        with zipfile.ZipFile(path) as archive:
            a = f"{state}_FACILITY_FILE.CSV"
            n = 0
            for n, row in table(archive, a, facility, {"REGISTRY_ID", "PRIMARY_NAME",
                        "LOCATION_ADDRESS", "SUPPLEMENTAL_LOCATION", "CITY_NAME", "STATE_CODE",
                        "POSTAL_CODE", "COLLECT_DESC", "ACCURACY_VALUE"}):
                for fei in scope:
                    key = COHORT[fei]
                    if name_candidate(row["PRIMARY_NAME"], key):
                        out[fei]["primary_name_candidates"].append(n)
                    street = shared_street(candidates[fei], row)
                    if street is not None:
                        out[fei]["shared_street_candidates"].append({
                            "data_record": n, "address_screen": street,
                            "method_as_reported": row["COLLECT_DESC"],
                            "accuracy_value_as_reported": row["ACCURACY_VALUE"],
                        })
            files[state]["tables"][a] = {"records": n, "crc32": facility[1], "bytes": facility[0]}
            a = f"{state}_ALTERNATIVE_NAME_FILE.CSV"
            n = 0
            for n, row in table(archive, a, alias, {"REGISTRY_ID", "ALTERNATIVE_NAME"}):
                for fei in scope:
                    if name_candidate(row["ALTERNATIVE_NAME"], COHORT[fei]):
                        out[fei]["alternate_name_candidates"].append(n)
            files[state]["tables"][a] = {"records": n, "crc32": alias[1], "bytes": alias[0]}
    if any(o["primary_name_candidates"] or o["alternate_name_candidates"] for o in out.values()):
        raise ValueError("Name candidate requires separate entity/date/point-method review")
    return {"fda_receipt_sha256": FDA_RECEIPT_SHA, "epa_archives": files,
            "fda_address_candidates": out, "verified_coordinates": 0, "hazard_joins": 0}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--archive-dir", type=Path, required=True)
    p.add_argument("--fda-receipt", type=Path, required=True)
    p.add_argument("--check", type=Path)
    args = p.parse_args()
    result = json.dumps(screen(args.fda_receipt, args.archive_dir), indent=2, sort_keys=True) + "\n"
    if args.check and args.check.read_text(encoding="utf-8") != result:
        p.exit(1, "Stored receipt differs from fresh replay\n")
    print(result, end="")


if __name__ == "__main__":
    main()
