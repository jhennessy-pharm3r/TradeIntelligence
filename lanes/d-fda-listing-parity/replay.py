#!/usr/bin/env python3
"""Reproduce the read-only weekly FDA/ImportDemo listing parity receipt."""
import argparse
from collections import Counter, defaultdict
import csv
from difflib import SequenceMatcher
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
FDA = "https://www.accessdata.fda.gov/premarket/ftparea/"
PINS = {
    "Registration": "6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd",
    "registration_listing": "a1f858ff7b5d155c2cf1d5182f83a6d23b906a616f933aa1142e9688c2c12a2d",
    "Listing_PCD": "ddce2cca4931cd576a113b1c99f5a0b730dba89c7d62879d369ec2c2479fdbff",
    "Listing_Proprietary_Name": "c0d406095edf807d4891f2e635ed1fad4b71ec31d65a9bf1a5930def65536d0e",
    "listing_estabtypes": "83fe0e8286708da3fa6740fabf8fd9dcd46b31e325196952d239ecb80a969db4",
}
RUNTIME = "src/stago-listing-directory.runtime.json"
RUNTIME_SHA = "0e0deb26857099bcd4e7e497749d3aa6cc9ffc16becc352ef31295f811def811"
ANCHORS = "lanes/c-fda-identity/registration-identity-receipt.json"
ANCHORS_SHA = "4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd"
AUDIT = "docs/audits/stago-original-coverage-recheck-2026-12-03.json"
AUDIT_SHA = "cdad08f9da404bb137b3b7de1ece0547051b51323d924bfb1c585dd3d50c4b8d"

# Logical records count from 1 (header), not physical lines.
FIELDS = {
    "Registration": ("REG_KEY", "REGISTRATION_NUMBER", "FEI_NUMBER", "ADDRESS_TYPE_ID", "NAME", "ISO_COUNTRY_CODE"),
    "registration_listing": ("REGISTRATION_LISTING_ID", "REG_KEY", "KEY_VAL", "PREMARKET_SUBMISSION_NUMBER"),
    "Listing_PCD": ("key_val", "PRODUCT_CODE"),
    "Listing_Proprietary_Name": ("LISTING_PROP_NAME_ID", "key_val", "PROPRIETARY_NAME"),
    "listing_estabtypes": ("REG_KEY", "REGISTRATION_LISTING_ID", "ESTABLISHMENT_TYPE_ID"),
}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def pinned(path, digest):
    data = path.read_bytes()
    require(sha256(data).hexdigest() == digest, f"{path.name}: input SHA-256 differs from exact audit pin")
    return data


def file_id(raw, *, proprietary=False):
    # Only the FDA proprietary-name table encodes FILE IDs with a literal .0.
    # Do not apply this to names, product model strings, or other tables.
    suffix = r"(?:\.0)?" if proprietary else ""
    match = re.fullmatch(r"([1-9][0-9]*)" + suffix, raw)
    return match.group(1) if match else None


def parse(folder, table, visit, quarantine_guard=None):
    blob = pinned(folder / f"{table}.zip", PINS[table])
    member = table + ".txt"
    with zipfile.ZipFile(io.BytesIO(blob)) as archive:
        require(archive.namelist() == [member], f"{table}: member inventory changed")
        info = archive.getinfo(member)
        # Full read verifies CRC in addition to the pinned outer SHA-256.
        raw = archive.read(info)
    try:
        text, encoding = raw.decode("utf-8-sig"), "utf-8-sig"
    except UnicodeDecodeError:
        text, encoding = raw.decode("cp1252", errors="strict"), "cp1252"
    # Reuse the existing FDA replay dialect; quote punctuation is not strictly CSV.
    records = csv.reader(io.StringIO(text, newline=""), delimiter="|")
    header = next(records)
    require(len(header) == len(set(header)) and set(FIELDS[table]) <= set(header), f"{table}: changed columns")
    required_indices = [header.index(k) for k in FIELDS[table]]
    counts = Counter()
    held = []
    for number, row in enumerate(records, 2):
        if not any(row):
            counts["blank"] += 1
            continue
        counts["nonblank"] += 1
        if len(row) > len(header) and not any(row[len(header):]):
            counts["extraEmptyFields"] += 1
            row = row[:len(header)]
        elif len(row) < len(header) and max(required_indices) < len(row):
            counts["missingOptionalTrailingFields"] += 1
            row += [""] * (len(header) - len(row))
        if len(row) != len(header):
            require(quarantine_guard and quarantine_guard(row), f"{table}: held row may intersect selected scope")
            held.append({"record": number, "fieldCount": len(row), "expected": len(header)})
            continue
        visit(dict(zip(header, row)), number)
        counts["screened"] += 1
    require(counts["screened"] + len(held) == counts["nonblank"], f"{table}: unaccounted source row")
    return dict(table=table, url=FDA + table + ".zip", zipBytes=len(blob), sha256=PINS[table],
                member=member, memberBytes=len(raw), memberSha256=sha256(raw).hexdigest(),
                memberCrc32=f"{info.CRC:08x}", packagingDate=list(info.date_time[:3]), encoding=encoding,
                rowCounts=dict(counts), quarantinedLocators=held)


def product_key(fei, name, code, application):
    return fei, name, code, application or None


def classify_literal_suffix(previous, original):
    # Used to describe held differences; never promotes nonexact label strings.
    changes = [v for v in SequenceMatcher(a=previous, b=original, autojunk=False).get_opcodes() if v[0] != "equal"]
    return len(changes) == 1 and changes[0][0] == "insert" and original[changes[0][3]:changes[0][4]] == ".0"


def compare(runtime_rows, original):
    previous = {}
    for row in runtime_rows:
        key = product_key(row["fei"], row["label"], row["code"], row["application"])
        require(key not in previous, "Duplicate existing analytical tuple key")
        previous[key] = row
    exact = previous.keys() & original.keys()
    raw_only = original.keys() - previous.keys()
    prior_only = previous.keys() - original.keys()
    dispositions = []
    held_original = set()
    excess_rows = []
    for key, prior in sorted(previous.items(), key=lambda pair: pair[1]["id"]):
        row_id = prior["id"]
        if key in exact:
            locators = original[key]
            by_listing = len({x[0] for x in locators})
            require(by_listing == prior["occurrences"], f"{row_id}: source listing occurrence mismatch")
            status = "exact-tuple-matched"
            if len(locators) != by_listing:
                excess_rows.append({"targetId": row_id, "originalRawOccurrences": len(locators),
                                    "distinctListingOccurrences": by_listing,
                                    "listingAndProprietaryNameLocators": [list(x) for x in sorted(locators)]})
        else:
            status = "held-label-not-exact"
            candidates = [candidate for candidate in raw_only
                          if candidate[0] == key[0] and candidate[2:] == key[2:]
                          and classify_literal_suffix(key[1], candidate[1])]
            require(len(candidates) == 1 and candidates[0] not in held_original,
                    f"{row_id}: nonexact string difference requires new review")
            candidate = candidates[0]
            held_original.add(candidate)
            locators = original[candidate]
            by_listing = len({x[0] for x in locators})
            require(by_listing == prior["occurrences"], f"{row_id}: held source occurrence mismatch")
        dispositions.append({"targetId": row_id, "disposition": status,
                             "originalRawOccurrences": len(locators),
                             "originalDistinctListingOccurrences": by_listing,
                             **({"observedDifference": "one literal .0 insertion in the original label",
                                 "candidateLocatorsNotIdentity": [list(x) for x in sorted(locators)]}
                                if status == "held-label-not-exact" else {})})
    require(held_original == raw_only, "Not every original-only tuple was dispositioned")
    return dict(exactTupleMatches=len(exact), originalOnlyKeysHeld=len(raw_only),
                upstreamOnlyKeysHeld=len(prior_only), excessRawOccurrenceRows=excess_rows,
                dispositionRows=dispositions)


def replay(folder):
    inventory = json.loads(pinned(ROOT / AUDIT, AUDIT_SHA))
    runtime = json.loads(pinned(ROOT / RUNTIME, RUNTIME_SHA))
    facility = json.loads(pinned(ROOT / ANCHORS, ANCHORS_SHA))
    selected = {r["fei"] for r in runtime["rows"]}
    anchors = {row["registration_key"]: row for row in facility["projection"]["rows"]
               if row["address_type_as_filed"] == "F" and row["fei"] in selected}
    require({r["fei"] for r in anchors.values()} == selected and len(anchors) == len(selected),
            "Missing/duplicate exact facility anchors")
    found = set()

    def registration(row, loc):
        k, fei = row["REG_KEY"], row["FEI_NUMBER"]
        if row["ADDRESS_TYPE_ID"] != "F" or (k not in anchors and fei not in selected):
            return
        require(k in anchors and k not in found, "Ambiguous exact facility anchor")
        a = anchors[k]
        require((a["fei"], a["registration_number"], a["establishment_name_as_filed"], a["country"],
                 a["logical_record_including_header"]) ==
                (fei, row["REGISTRATION_NUMBER"], row["NAME"], row["ISO_COUNTRY_CODE"], loc),
                "Exact FDA facility anchor mismatch")
        found.add(k)

    # The known malformed row has a valid original REG_KEY and FEI at stable
    # leading fields, outside the seven known anchors. Never inspect/publish contact fields.
    def registration_quarantine(row):
        return (len(row) >= 7 and file_id(row[0]) and row[0] not in anchors
                and file_id(row[2]) and row[2] not in selected)

    sources = [parse(folder, "Registration", registration, registration_quarantine)]
    require(found == set(anchors), "Not all selected FDA facility anchors were seen")
    listings, by_file = {}, defaultdict(list)

    def listing(row, loc):
        k = row["REG_KEY"]
        if k not in found:
            return
        lid, fid = file_id(row["REGISTRATION_LISTING_ID"]), file_id(row["KEY_VAL"])
        app = row["PREMARKET_SUBMISSION_NUMBER"]
        require(lid and fid and lid not in listings and
                (not app or re.fullmatch(r"(?:K|DEN)\d{6}", app)), "Invalid selected listing fields")
        listings[lid] = k
        by_file[fid].append((lid, loc, anchors[k]["fei"], app))

    sources.append(parse(folder, "registration_listing", listing))
    codes, names, name_ids, code_pairs = defaultdict(list), defaultdict(list), set(), set()

    def code(row, loc):
        f, c = row["key_val"], row["PRODUCT_CODE"]
        if f not in by_file:
            return
        require(re.fullmatch(r"[A-Z0-9]{3}", c) and (f, c) not in code_pairs, "Unexpected code relation")
        code_pairs.add((f, c))
        codes[f].append((c, loc))

    def name(row, loc):
        f = file_id(row["key_val"], proprietary=True)
        if f not in by_file:
            return
        n, value = file_id(row["LISTING_PROP_NAME_ID"]), row["PROPRIETARY_NAME"]
        require(n and n not in name_ids and value.strip() and value.isprintable(), "Invalid name relation")
        name_ids.add(n)
        names[f].append((value, n, loc))

    sources.extend([parse(folder, "Listing_PCD", code), parse(folder, "Listing_Proprietary_Name", name)])
    require(set(by_file) == set(codes) == set(names), "Missing code or proprietary name for selected listing ID")
    role_rows = set()

    def role(row, loc):
        k, lid, rid = row["REG_KEY"], row["REGISTRATION_LISTING_ID"], row["ESTABLISHMENT_TYPE_ID"]
        if lid not in listings:
            return
        require(listings[lid] == k and file_id(rid) and (k, lid, rid) not in role_rows,
                "Invalid selected establishment role relationship")
        role_rows.add((k, lid, rid))

    sources.append(parse(folder, "listing_estabtypes", role))
    require(len({tuple(s["packagingDate"]) for s in sources}) == 1, "Mixed FDA weekly source packaging dates")
    raw = defaultdict(list)
    for f, selected_listings in by_file.items():
        for lid, listing_record, fei, app in selected_listings:
            for value, name_id, name_record in names[f]:
                for product_code, code_record in codes[f]:
                    raw[product_key(fei, value, product_code, app)].append(
                        (lid, f, listing_record, name_id, name_record, code_record))
    raw_count = sum(map(len, raw.values()))
    unique_listing_occurrences = sum(len({entry[0] for entry in v}) for v in raw.values())
    declared = inventory["registry"]["knownCohort"]
    require((len(listings), len(by_file), len(code_pairs), len(name_ids), len(role_rows), raw_count, len(raw)) ==
            tuple(declared[k] for k in ("listingIds", "fileIds", "codeRows", "proprietaryNameRows", "roleRows",
                                        "expandedNameCodeApplicationTuples", "distinctTuples")),
            "#311 raw inventory numbers changed")
    require((unique_listing_occurrences, len(runtime["rows"])) ==
            (runtime["counts"]["expandedObservations"], runtime["counts"]["distinctCombinations"]),
            "Saved reviewer scope does not reconcile after name-relation deduplication")
    comparison = compare(runtime["rows"], raw)
    require(sum(r["originalRawOccurrences"] - r["distinctListingOccurrences"]
                for r in comparison["excessRawOccurrenceRows"]) == raw_count - unique_listing_occurrences,
            "Not all extra original occurrences are accounted for")
    return dict(schemaVersion=1, checkedOn="2026-12-03", upstream=runtime["upstream"]["commit"],
                sourceReplayStatus="five exact pinned original archives; repository-only comparison",
                sourceInputs=[{"path": path, "sha256": digest}
                              for path, digest in ((RUNTIME, RUNTIME_SHA), (ANCHORS, ANCHORS_SHA), (AUDIT, AUDIT_SHA))],
                sources=sources,
                locatorColumns=["registrationListingId", "fileId", "listingRecord", "proprietaryNameId",
                                "proprietaryNameRecord", "codeRecord"],
                counts=dict(exactFiledAddressFeis=len(selected), exactListingIds=len(listings),
                            distinctFileIds=len(by_file), codeSourceRows=len(code_pairs),
                            proprietaryNameSourceRows=len(name_ids), establishmentRoleSourceRows=len(role_rows),
                            rawExpandedOccurrences=raw_count, distinctListingTupleOccurrences=unique_listing_occurrences,
                            repeatedSameListingTupleOccurrences=raw_count - unique_listing_occurrences,
                            originalDistinctTuples=len(raw), upstreamDistinctTuples=len(runtime["rows"])),
                scope="No new product/account/authorization identity, material, current operation, historical ownership, trade, role-label parity, source date parity, or runtime admission.",
                **comparison)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archives", type=Path, required=True)
    parser.add_argument("--output", type=Path, help="Write a first-pass aggregate/disposition receipt to inspect")
    args = parser.parse_args()
    result = replay(args.archives)
    if args.output:
        args.output.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    else:
        require(result == json.loads((HERE / "receipt.json").read_text()), "Saved exact tuple receipt mismatch")
        print(json.dumps({**result["counts"], "exactTupleMatches": result["exactTupleMatches"],
                          "originalOnlyKeysHeld": result["originalOnlyKeysHeld"],
                          "upstreamOnlyKeysHeld": result["upstreamOnlyKeysHeld"]}, sort_keys=True))


if __name__ == "__main__":
    main()
