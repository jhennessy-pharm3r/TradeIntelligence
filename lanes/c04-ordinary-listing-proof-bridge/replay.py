#!/usr/bin/env python3
"""Reconcile previously reviewed ordinary FDA filing observations to directory rows."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from dataclasses import dataclass
import json
from pathlib import Path
import runpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
COMMON = runpy.run_path(str(HERE.parent / "d-fda-listing-parity" / "replay.py"))
require, pinned, parse, file_id = (COMMON[k] for k in ("require", "pinned", "parse", "file_id"))
INPUTS = {
    "lanes/d-fda-listings/receipt.json": "eb6f76ba0ed7ab378834c98a58b4c2bd052710bb8ca0b2ae22b0887b139a7f5b",
    "lanes/d-ordinary-equipment-cohort/receipt.json": "d2fe0b0d3e6f3f6fcd1a95b6eeb8a86340496e1c6c5c653d1b0884fbb929993a",
    "lanes/d-fda-listing-parity/receipt.json": "6b4793884c36f6f4f6aa6275dd51c06cc562d18831d1c46bf8da0c6548fa5ddc",
    "src/stago-listing-directory.runtime.json": COMMON["RUNTIME_SHA"],
}


@dataclass(frozen=True)
class Selected:
    fei: str
    reg_key: str
    listing_id: str
    file_id: str
    listing_loc: int
    code_loc: int
    name_id: str
    original_name_file_id: str
    approved_literal: str
    name_loc: int


def selections(us, later):
    result = []
    for src, old in ((us["listings"], True), (later["weekly"]["new_listings"], False)):
        for listing in src:
            require(listing["product_code"] == "JPA", "nonordinary product code in selected receipt")
            for label in listing["proprietary_names" if old else "labels"]:
                result.append(Selected(us["scope"]["fei"] if old else listing["fei"],
                    us["scope"]["registration_key"] if old else listing["registration_key"],
                    listing["listing_id"], listing["file_id"],
                    listing["listing_record" if old else "listing_logical_record_including_header"],
                    listing["code_record" if old else "code_logical_record_including_header"],
                    label["proprietary_name_id"], label["raw_file_id"], label["name_as_filed"],
                    label["record" if old else "logical_record_including_header"]))
    require((len({x.listing_id for x in result}), len(result)) == (23, 34),
            "approved ordinary denominator changed")
    require(len({(x.listing_id, x.name_id) for x in result}) == len(result), "duplicated approved relationship")
    return result


def exact_key(fei, literal, code, application):
    # Comparison against the immutable exact directory text only, never a loose crosswalk.
    return fei, literal, code, application or None


def compare(selected, file_rows, directory, parity):
    allowed_names = {(x.fei, x.approved_literal, "JPA") for x in selected}
    rows = defaultdict(list)
    for row in directory:
        key = exact_key(row["fei"], row["label"], row["code"], row["application"])
        if key[:3] in allowed_names:
            rows[key].append(row)
    dispositions = {r["targetId"]: r for r in parity}
    result = []
    for x in selected:
        app = file_rows[x.listing_loc]["PREMARKET_SUBMISSION_NUMBER"]
        key = exact_key(x.fei, x.approved_literal, "JPA", app)
        matches = rows[key]
        # An exact tuple with a held archive parity status is not accepted.
        if len(matches) != 1:
            state = "held-no-exact-directory-tuple" if not matches else "held-ambiguous-directory-key"
        elif dispositions.get(matches[0]["id"], {}).get("disposition") != "exact-tuple-matched":
            state = "held-not-exact-in-directory-parity"
        else:
            state = "exact-filing-tuple-present"
        result.append({"fei": x.fei, "registrationListingId": x.listing_id, "fileId": x.file_id,
                       "proprietaryNameId": x.name_id, "archiveLocators": [x.listing_loc, x.code_loc, x.name_loc],
                       "state": state, "existingDirectoryId": matches[0]["id"] if state == "exact-filing-tuple-present" else None})
    groups = defaultdict(set)
    for row in result:
        if row["existingDirectoryId"]:
            groups[row["existingDirectoryId"]].add(row["registrationListingId"])
    for target, known in groups.items():
        require(len(known) <= dispositions[target]["originalDistinctListingOccurrences"],
                "ordinary support exceeds reviewed original tuple relationship count")
    return result, groups, dispositions


def replay(folder):
    us, later, parity, directory = (json.loads(pinned(ROOT / p, digest)) for p, digest in INPUTS.items())
    selected = selections(us, later)
    facilities = {x["registration_logical_record_including_header"]: x for x in later["weekly"]["facilities"]
                  if x["fei"] in {s.fei for s in selected}}
    by_reg_key = {a["registration_key"]: a["fei"] for a in facilities.values()}
    require(len(facilities) == 3 and all(by_reg_key.get(x.reg_key) == x.fei for x in selected),
            "ordinary entity selector does not share the established FEI registration anchor")
    reqs = {"Registration": set(facilities),
            "registration_listing": {x.listing_loc for x in selected},
            "Listing_PCD": {x.code_loc for x in selected},
            "Listing_Proprietary_Name": {x.name_loc for x in selected}}
    kept, original_pins = {}, []
    for table, wanted in reqs.items():
        retained = {}
        def visit(row, number):
            # Only source fields at approved ordinary locators are retained or evaluated.
            if number in wanted:
                retained[number] = {field: row[field] for field in COMMON["FIELDS"][table]}
        def quarantine(row):
            return (len(row) >= 7 and bool(file_id(row[0])) and bool(file_id(row[2])) and
                    row[0] not in by_reg_key and row[2] not in set(by_reg_key.values()))
        original = parse(folder, table, visit, quarantine if table == "Registration" else None)
        require(set(retained) == wanted, "an approved source locator was not replayed")
        agreed = next((s for s in parity["sources"] if s["table"] == table), None)
        require(original == agreed, "original archive identity differs from independently reviewed parity")
        original_pins.append({k: original[k] for k in ("table", "url", "sha256", "member", "packagingDate")})
        kept[table] = retained
    for locator, anchor in facilities.items():
        r = kept["Registration"][locator]
        require((r["FEI_NUMBER"], r["REG_KEY"], r["ADDRESS_TYPE_ID"], r["ISO_COUNTRY_CODE"]) ==
                (anchor["fei"], anchor["registration_key"], "F", anchor["filed_address_country"]),
                "bad FDA registration owner/date-grain anchor")
    for x in selected:
        l = kept["registration_listing"][x.listing_loc]
        c = kept["Listing_PCD"][x.code_loc]
        n = kept["Listing_Proprietary_Name"][x.name_loc]
        require((l["REGISTRATION_LISTING_ID"], l["REG_KEY"], l["KEY_VAL"]) == (x.listing_id, x.reg_key, x.file_id),
                "wrong original FDA registration-listing relationship")
        require((c["key_val"], c["PRODUCT_CODE"]) == (x.file_id, "JPA"), "incorrect exact product code witness")
        require((n["LISTING_PROP_NAME_ID"], n["key_val"], n["PROPRIETARY_NAME"]) ==
                (x.name_id, x.original_name_file_id, x.approved_literal) and
                file_id(n["key_val"], proprietary=True) == x.file_id, "incorrect name record, exact literal or original FILE")
    result, groups, dispositions = compare(selected, kept["registration_listing"], directory["rows"], parity["dispositionRows"])
    multiplicity = Counter(len(v) for v in groups.values())
    return {
        "schemaVersion": 1, "scope": "previously reviewed ordinary JPA listing and proprietary-name observations only",
        "sourceInputs": [{"path": path, "sha256": digest} for path, digest in INPUTS.items()],
        "archiveSources": original_pins,
        "upstreamDirectoryCommit": directory["upstream"]["commit"],
        "grains": {"reviewedFeis": len(facilities), "reviewedListingRelationships": len({x.listing_id for x in selected}),
                   "reviewedNameOccurrences": len(selected), "existingDirectoryTuples": len(directory["rows"]),
                   "exactNameOccurrenceMatches": sum(r["state"] == "exact-filing-tuple-present" for r in result),
                   "heldNameOccurrences": sum(r["state"] != "exact-filing-tuple-present" for r in result),
                   "existingDirectoryRowsWithOrdinaryProof": len(groups),
                   "directoryRowsWithMultipleOrdinaryListings": sum(n for k, n in multiplicity.items() if k > 1),
                   "directoryRowsOutsideThisProof": len(directory["rows"]) - len(groups),
                   "newProductOrRuntimeRecords": 0},
        "locatorColumnOrder": ["registration_listing", "Listing_PCD", "Listing_Proprietary_Name"],
        "ordinaryAuditLinks": result,
        "existingDirectoryLinkCounts": [
            {"existingDirectoryId": target, "ordinaryListingRelationships": len(keys),
             "alreadyReviewedOriginalListingOccurrences": dispositions[target]["originalDistinctListingOccurrences"]}
            for target, keys in sorted(groups.items())
        ],
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archives", type=Path)
    p.add_argument("--emit", action="store_true")
    args = p.parse_args()
    output = json.dumps(replay(args.archives), indent=2) + "\n"
    if args.emit:
        print(output, end="")
    else:
        require(output == (HERE / "receipt.json").read_text(), "exact ordinary proof differs; review required")
        print("Verified pinned FDA archives and bounded ordinary equipment filing proof")
