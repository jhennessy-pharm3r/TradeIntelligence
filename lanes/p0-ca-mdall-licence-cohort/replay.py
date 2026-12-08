"""Reconcile three exact MDALL company licence result sets with five exact controls."""
import argparse
import hashlib
import json
from collections import Counter
from pathlib import Path

COMPANIES = {103099: "DIAGNOSTICA STAGO SAS", 131868: "TCOAG IRELAND LIMITED", 138033: "BIOCYTEX"}
CONTROLS = {13243: 131868, 63757: 131868, 68819: 131868, 92654: 138033, 93112: 138033}
FIELDS = ("original_licence_no", "company_id", "licence_name", "licence_status",
          "first_licence_status_dt", "end_date", "last_refresh_dt", "licence_type_desc")
BASE = "https://health-products.canada.ca/api/medical-devices/"


def require(test, message):
    if not test:
        raise ValueError(message)


def build(directory):
    pins = {}

    def record(stem, route):
        a, b = ((directory / f"{stem}.{i}.json").read_bytes() for i in (1, 2))
        require(a == b, f"{stem}: captures differ")
        pins[stem] = {"url": BASE + route + "&lang=en&type=json",
                      "bytes": len(a), "sha256": hashlib.sha256(a).hexdigest()}
        return json.loads(a)

    groups, controls, seen = [], [], set()
    for company_id, name in COMPANIES.items():
        company = record(f"company-{company_id}", f"company/?id={company_id}")
        require((company["company_id"], company["company_name"]) == (company_id, name), str(company_id))
        by_company = record(f"licences-{company_id}", f"licence/?company_id={company_id}")
        require(isinstance(by_company, list) and by_company, f"{company_id}: expected an array of licences")
        summary = Counter()
        for offset, licence in enumerate(by_company):
            number = licence["original_licence_no"]
            require(licence["company_id"] == company_id and isinstance(number, int)
                    and number not in seen, f"{number}: duplicate or wrong licence company")
            seen.add(number)
            code = licence["licence_status"]
            require(code in {"I", "O", "C"}, f"{number}: unexpected status code")
            require((code == "I") == (licence["end_date"] is None), f"{number}: conflicting status/date")
            summary[code] += 1
            if number not in CONTROLS:
                continue
            exact = record(f"licence-{number}", f"licence/?id={number}")
            require(company_id == CONTROLS[number] and exact == licence, f"{number}: mismatch")
            controls.append({"companyResultIndex": offset, **{field: exact[field] for field in FIELDS}})
        groups.append({"companyId": company_id, "filedName": name, "licences": len(by_company),
                       "byStatus": dict(sorted(summary.items())),
                       "sourceRefreshDates": sorted({row["last_refresh_dt"] for row in by_company})})
    require({r["original_licence_no"] for r in controls} == set(CONTROLS), "missing exact controls")
    devices, repeated = {}, {}
    counts = {}
    for number in CONTROLS:
        stem = f"devices-{number}"
        rows = record(stem, f"device/?licence_number={number}")
        require(isinstance(rows, list), f"{number}: expected device array")
        counts[str(number)] = len(rows)
        matching = {}
        for offset, row in enumerate(rows):
            parent = row["original_licence_no"]
            if parent not in CONTROLS:
                continue
            key = (parent, row["device_id"])
            require(key not in matching, f"{key}: duplicate device tuple")
            matching[key] = (offset, row)
        require(any(key[0] == number for key in matching), f"{number}: no exact device children")
        values = {key: row for key, (_, row) in matching.items()}
        if repeated:
            require(repeated == values, f"{number}: inconsistent target projection across requests")
        repeated = values
        for key, (offset, row) in matching.items():
            if key[0] == number:
                devices[key] = {"resultIndex": offset, "requestKey": stem,
                                **{field: row[field] for field in ("original_licence_no", "device_id",
                                    "trade_name", "first_licence_dt", "end_date")}}
    return {"authority": "Health Canada — Medical Devices Active Licence Listing",
            "capturedUtcDate": "2026-12-08", "licence": "Open Government Licence – Canada",
            "companyCohorts": groups, "selectedExactLicenceRows": sorted(controls, key=lambda r: r["original_licence_no"]),
            "deviceRequestRawCounts": counts,
            "selectedExactDeviceRows": [devices[key] for key in sorted(devices)],
            "requestPins": dict(sorted(pins.items()))}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--check", type=Path)
    args = parser.parse_args()
    result = build(args.directory)
    if args.check:
        require(result == json.loads(args.check.read_bytes()), "receipt changed")
        print(f"{len(result['requestPins'])} pairs matched; " 
              f"{sum(g['licences'] for g in result['companyCohorts'])} distinct licence IDs; "
              f"{len(result['selectedExactLicenceRows'])} exact per-licence controls; "
              f"{len(result['selectedExactDeviceRows'])} exact licence–device tuples")
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
