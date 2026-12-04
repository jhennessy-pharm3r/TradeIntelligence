#!/usr/bin/env python3
"""Verify the exact CRO filing metadata, not the statements themselves."""
import argparse
import hashlib
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlencode

HERE = Path(__file__).resolve().parent
CRO = "https://opendata.cro.ie"
CKAN = CRO + "/api/3/action"
PACKAGE_URL = CKAN + "/package_show?id=financial-statements"
LICENCE = "https://creativecommons.org/licenses/by/4.0/"
PACKAGE_ID = "99e64d94-0a2f-4cd1-b237-7164bec1426e"
COMPANY, NAME = "482053", "TCOAG IRELAND LIMITED"
RESOURCES = {
    "2022": ("508d4f8a-74a1-40c7-8b86-cdf0d54a4929", "SR1988935"),
    "2023": ("dd413039-f628-4931-9788-dfc38eaf6b99", "SR4077403"),
    "2024": ("4dc79788-845b-4373-aaf9-77be6feb049b", "SR6906339"),
}
FIELDS = {
    "company_num": "text", "company_name": "text", "submission_num": "text",
    "submission_rec_date": "timestamp", "submission_eff_date": "timestamp",
    "submissions_accounts_to_date": "timestamp",
}


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def endpoint(resource):
    return CKAN + "/datastore_search?" + urlencode({
        "resource_id": resource, "filters": json.dumps({"company_num": COMPANY}, separators=(",", ":")),
        "fields": ",".join(FIELDS), "limit": 10,
    }, quote_via=quote)


def payload(response):
    require(response.get("success") is True and isinstance(response.get("result"), dict),
            "not an official success envelope")
    return response["result"]


def catalogue(response):
    p = payload(response)
    require((p.get("id"), p.get("name"), p.get("license_id"), p.get("license_url")) ==
            (PACKAGE_ID, "financial-statements", "CC-BY-4.0", LICENCE), "licence or catalogue changed")
    resources = p.get("resources", [])
    require(isinstance(resources, list), "missing resources")
    current = {}
    for year, (source, _) in RESOURCES.items():
        exact = [r for r in resources if r.get("id") == source]
        require(len(exact) == 1 and exact[0].get("name") == "Financial Statements " + year and
                exact[0].get("datastore_active") is True, "wrong publisher period resource")
        current[year] = exact[0]["id"]
    return current


def civil(s):
    require(isinstance(s, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T00:00:00", s),
            "unexpected source timestamp precision")
    return date.fromisoformat(s[:10])


def filing(response, year):
    source, submission = RESOURCES[year]
    r = payload(response)
    rows = r.get("records")
    require(r.get("filters") == {"company_num": COMPANY} and r.get("resource_id") == source,
            "query exact company or period changed")
    require(r.get("total") == 1 and r.get("total_was_estimated") is False and
            isinstance(rows, list) and len(rows) == 1, "incomplete or duplicate exact records")
    fields = r.get("fields", [])
    require(len(fields) == len(FIELDS) and {f.get("id"): f.get("type") for f in fields} == FIELDS,
            "wrong field-restricted response shape")
    row = rows[0]
    require(set(row) == set(FIELDS), "unapproved or missing record fields")
    require((row["company_num"], row["company_name"], row["submission_num"]) ==
            (COMPANY, NAME, submission), "incorrect legal filer or exact submission key")
    accounts, effective, received = (row["submissions_accounts_to_date"], row["submission_eff_date"], row["submission_rec_date"])
    require(civil(accounts).isoformat() == year + "-12-31" and civil(accounts) < civil(effective) <= civil(received),
            "wrong accounts-to period or date chronology")
    return {"resourceYearLabel": year, "resourceId": source, "companyNumber": COMPANY, "companyNameAsFiled": NAME,
            "submissionNumber": submission, "accountsToAsSupplied": accounts,
            "submissionEffectiveAsSupplied": effective, "submissionReceivedAsSupplied": received}


def replay(directory):
    sources = {"cro-package.json": PACKAGE_URL} | {
        f"cro-{year}.json": endpoint(source) for year, (source, _) in RESOURCES.items()}
    require({p.name for p in directory.glob("*.json")} == set(sources), "wrong captured object set")
    responses, originals = {}, []
    for file, url in sources.items():
        raw = (directory / file).read_bytes()
        require(0 < len(raw) <= 100_000, "unexpected original byte count")
        responses[file] = json.loads(raw)
        originals.append({"captureFile": file, "url": url, "bytes": len(raw),
                          "sha256": hashlib.sha256(raw).hexdigest(),
                          "locator": "/result/resources" if file == "cro-package.json" else "/result/records/0"})
    catalogue(responses["cro-package.json"])
    rows = [filing(responses[f"cro-{year}.json"], year) for year in RESOURCES]
    return {"schemaVersion": 1, "capturedOnUtc": "2026-12-04", "publisher": "Companies Registration Office (Ireland)",
            "dataset": CRO + "/dataset/financial-statements", "licence": LICENCE,
            "sourceGrain": "CRO financial statement submission index, not the underlying statements",
            "coverage": {"exactCompanyNumbers": 1, "resourceYearLabelsChecked": 3, "exactSubmissions": 3,
                         "accountBodiesVerified": 0, "ownershipOrOperationsClaimsAdded": 0, "runtimeRecordsAdded": 0},
            "originals": originals, "filingIndex": rows}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("directory", type=Path)
    cli.add_argument("--emit", action="store_true")
    args = cli.parse_args()
    out = json.dumps(replay(args.directory), ensure_ascii=False, indent=2) + "\n"
    if args.emit:
        print(out, end="")
    else:
        require(out == (HERE / "receipt.json").read_text(), "pinned provenance differs; independent review required")
        print("Verified four originals and three exact Irish CRO submission-index records")
