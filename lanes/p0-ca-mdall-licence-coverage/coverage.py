"""Count licence–device pairs across all 106 parents from pinned original bytes."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def build(receipt, directory):
    def load(stem):
        pin = receipt["requestPins"][stem]
        a = (directory / f"{stem}.1.json").read_bytes()
        b = (directory / f"{stem}.2.json").read_bytes()
        require(a == b and len(a) == pin["bytes"] and sha256(a).hexdigest() == pin["sha256"],
                f"Original mismatch for {stem}")
        return json.loads(a)

    parents = {}
    for company in receipt["companyCohorts"]:
        cid = company["companyId"]
        rows = load(f"licences-{cid}")
        require(len(rows) == company["licences"], f"{cid}: licence count mismatch")
        for r in rows:
            number = r["original_licence_no"]
            require(r["company_id"] == cid and number not in parents, f"{number}: wrong/duplicate company")
            parents[number] = r

    expected, locations, response_counts = None, set(), {}
    for stem in sorted(k for k in receipt["requestPins"] if k.startswith("devices-")):
        rows = load(stem)
        response_counts[stem] = len(rows)
        require(len(rows) == receipt["deviceRequestRawCounts"][stem.removeprefix("devices-")],
                f"{stem}: unexpected raw row count")
        projected = {}
        for r in rows:
            number = r["original_licence_no"]
            if number not in parents:
                continue
            key = (number, r["device_id"])
            require(key not in projected, f"{stem}: duplicate pair {key}")
            first, end = r["first_licence_dt"], r["end_date"]
            require(first and (not end or end >= first), f"{stem}: missing or reversed device dates {key}")
            projected[key] = r
        if expected is None:
            expected = projected
            locations = {number for number, _ in expected}
        else:
            require(projected == expected, f"{stem}: exact-pair projections disagree")
    require(expected and locations == set(parents), "No matching device row for a captured parent licence")
    review_keys = {(r["original_licence_no"], r["device_id"]) for r in receipt["selectedExactDeviceRows"]}
    require(review_keys <= expected.keys(), "Previously verified device pair missing")

    by_id = defaultdict(list)
    by_company = defaultdict(Counter)
    for key, row in expected.items():
        parent = parents[key[0]]
        by_id[key[1]].append((parent["company_id"], row["trade_name"]))
        counts = by_company[parent["company_id"]]
        counts["licenceDevicePairs"] += 1
        if parent["licence_status"] == "I":
            counts["activeParentDeviceHasEnd" if row["end_date"] else "activeParentDeviceNoEnd"] += 1
        else:
            counts["nonActiveParentDeviceHasEnd" if row["end_date"] else "nonActiveParentDeviceNoEnd"] += 1

    repeated = [rows for rows in by_id.values() if len(rows) > 1]
    return {
        "publisher": receipt["authority"],
        "sourceCaptureUtc": receipt["capturedUtcDate"],
        "parentLicences": len(parents),
        "licenceDevicePairs": len(expected),
        "distinctInternalDeviceIds": len(by_id),
        "repeatedInternalDeviceIds": len(repeated),
        "addedPairsDueToRepetition": sum(len(rows) - 1 for rows in repeated),
        "repeatedDeviceIdsWithDifferentCompanies": sum(len({cid for cid, _ in rows}) > 1 for rows in repeated),
        "repeatedDeviceIdsWithDifferentLabels": sum(len({name for _, name in rows}) > 1 for rows in repeated),
        "previouslyCheckedDevicePairsInCohort": len(review_keys),
        "deviceResponseRowCounts": response_counts,
        "companies": [{"companyId": c["companyId"], "filedName": c["filedName"],
                       "parentLicences": c["licences"], **by_company[c["companyId"]]}
                      for c in receipt["companyCohorts"]],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("originals", type=Path)
    parser.add_argument("--check", type=Path)
    args = parser.parse_args()
    result = build(json.loads(args.receipt.read_bytes()), args.originals)
    if args.check:
        require(result == json.loads(args.check.read_bytes()), "Coverage receipt changed")
    else:
        print(json.dumps(result, indent=2))
