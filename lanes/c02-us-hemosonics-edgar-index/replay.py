#!/usr/bin/env python3
"""HemoSonics exact SEC issuer index only; no underlying filing or contact data."""
from collections import Counter
from datetime import date, datetime
from pathlib import Path
import argparse
import hashlib
import json
import re

HERE = Path(__file__).resolve().parent
CIK = "0001495388"
ISSUER = "HemoSonics, LLC"
URL = f"https://data.sec.gov/submissions/CIK{CIK}.json"
FIELDS = ("accessionNumber", "form", "filingDate", "acceptanceDateTime", "reportDate")


def require(condition, description):
    if not condition:
        raise ValueError(description)


def unique_object(pairs):
    value = dict(pairs)
    require(len(pairs) == len(value), "duplicate JSON key")
    return value


def project(response):
    require(response.get("cik") == CIK and response.get("name") == ISSUER, "wrong exact EDGAR filer")
    filings = response.get("filings")
    require(isinstance(filings, dict) and filings.get("files") == [], "supplemental filing chunks require fresh review")
    recent = filings.get("recent")
    require(isinstance(recent, dict), "missing EDGAR filing arrays")
    require(all(isinstance(recent.get(key), list) and len(recent[key]) == 5 for key in FIELDS),
            "inconsistent or changed source array denominator")
    result = []
    seen = set()
    for accession, form, filed, accepted, report in zip(*(recent[x] for x in FIELDS), strict=True):
        require(isinstance(accession, str) and re.fullmatch(CIK + r"-\d{2}-\d{6}", accession)
                and accession not in seen, "wrong-filer or duplicate accession")
        require(form == "D", "different filing classification")
        require(isinstance(filed, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", filed), "invalid filing date")
        require(isinstance(accepted, str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z", accepted),
                "invalid source-supplied acceptance timestamp")
        date.fromisoformat(filed)
        datetime.fromisoformat(accepted)
        require(report == "", "unexpected report date requires fresh review")
        seen.add(accession)
        result.append({"accessionNumber": accession, "form": form, "filingDate": filed,
                       "acceptanceDateTimeAsSupplied": accepted, "reportDate": None})
    days = {r["filingDate"] for r in result}
    return {
        "identity": {"registryNamespace": "US SEC EDGAR CIK", "cik": CIK, "conformedIssuerName": ISSUER},
        "coverage": {"distinctAccessions": len(seen), "distinctFilingDates": len(days),
                     "formCounts": dict(Counter(r["form"] for r in result)),
                     "firstFilingDate": min(days), "lastFilingDate": max(days),
                     "additionalHistoryFilesReferenced": 0, "rowsWithNonEmptyReportDate": 0,
                     "rowsWithDifferentFilingAndAcceptanceCalendarDate":
                         sum(r["filingDate"] != r["acceptanceDateTimeAsSupplied"][:10] for r in result)},
        "filings": result,
    }


def replay(path):
    raw = path.read_bytes()
    require(0 < len(raw) <= 10_000, "unexpected source body size")
    result = project(json.loads(raw, object_pairs_hook=unique_object))
    return {"schemaVersion": 1, "capturedOnUtc": "2026-12-04", "publisher": "U.S. SEC EDGAR",
            "origin": {"url": URL, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest(),
                       "locators": ["/cik", "/name", "/filings/files", "/filings/recent"]},
            "docs": "https://www.sec.gov/search-filings/edgar-application-programming-interfaces",
            "rights": "https://www.sec.gov/about/webmaster-frequently-asked-questions",
            "fairAccess": "https://www.sec.gov/search-filings/edgar-search-assistance/accessing-edgar-data",
            **result}


if __name__ == "__main__":
    arg = argparse.ArgumentParser()
    arg.add_argument("path", type=Path)
    arg.add_argument("--emit", action="store_true")
    opts = arg.parse_args()
    rendered = json.dumps(replay(opts.path), indent=2) + "\n"
    if opts.emit:
        print(rendered, end="")
    else:
        require(rendered == (HERE / "receipt.json").read_text(), "reviewed exact source bytes or projection changed")
        print("Verified one exact SEC filer and five distinct administrative index records")
