#!/usr/bin/env python3
"""Check narrowly selected Companies House index dates; no filer documents."""
import argparse
import hashlib
import json
import re
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path

HERE = Path(__file__).resolve().parent
COMPANY, NAME = "05335357", "DIAGNOSTICA STAGO UK LTD"
URL = f"https://find-and-update.company-information.service.gov.uk/company/{COMPANY}/filing-history?page=1"
RIGHTS = "https://www.gov.uk/government/publications/companies-house-accreditation-to-information-fair-traders-scheme/public-task-copyright-and-crown-copyright"
SELECTED = {
    1: ("28 Aug 2026", "CS01", r"Confirmation statement made on (\d+ [A-Za-z]+ \d{4})\b"),
    7: ("23 Jan 2026", "CS01", r"Confirmation statement made on (\d+ [A-Za-z]+ \d{4})\b"),
    18: ("25 Jan 2022", "SH01", r"Statement of capital following an allotment of shares on (\d+ [A-Za-z]+ \d{4})\b"),
}
FILING_TYPES = {"CS01": "confirmation-statement date reported by the index",
                "SH01": "share-allotment date reported by the index"}


def require(ok, why):
    if not ok:
        raise ValueError(why)


class Index(HTMLParser):
    def __init__(self):
        super().__init__()
        self.table = False
        self.tables = 0
        self.in_row = False
        self.cell = 0
        self.data = []
        self.rows = 0
        self.picked = {}
        self.in_body = None
        self.body = {"identity": [], "heading": []}

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "h1":
            self.in_body = "heading"
        if tag == "p" and attr.get("id") == "company-number":
            self.in_body = "identity"
        if tag == "table" and attr.get("id") == "fhTable":
            self.table = True
            self.tables += 1
        if self.table and tag == "tr":
            self.in_row = True
            self.cell = 0
            self.data = [[], [], []]
        if self.in_row and tag == "td":
            self.cell += 1

    def handle_endtag(self, tag):
        if ((tag == "h1" and self.in_body == "heading") or
                (tag == "p" and self.in_body == "identity")):
            self.in_body = None
        if tag == "tr" and self.in_row:
            if self.cell:
                self.rows += 1
                if self.rows in SELECTED:
                    self.picked[self.rows] = tuple(" ".join("".join(x).split()) for x in self.data)
            self.in_row = False
        if tag == "table" and self.table:
            self.table = False

    def handle_data(self, data):
        if self.in_body:
            self.body[self.in_body].append(data)
        if self.in_row and self.rows + 1 in SELECTED and 1 <= self.cell <= 3:
            self.data[self.cell - 1].append(data)


def project(raw):
    idx = Index()
    idx.feed(raw.decode("utf-8"))
    label = " ".join("".join(idx.body["heading"]).split())
    number = " ".join("".join(idx.body["identity"]).split()).split()
    require(label == NAME and number == ["Company", "number", COMPANY], "wrong exact company index")
    require(idx.tables == 1 and idx.rows == 25 and set(idx.picked) == set(SELECTED),
            "unexpected first-index-page scope")
    selected = []
    for position, (expected_file_date, expected_type, filed_date_pattern) in SELECTED.items():
        index_date, form, narrative = idx.picked[position]
        require((index_date, form) == (expected_file_date, expected_type), "wrong scoped filing row or date")
        dates = set(re.findall(filed_date_pattern, narrative))
        require(len(dates) == 1, "missing or contradictory indexed event date")
        event = datetime.strptime(dates.pop(), "%d %B %Y").date()
        indexed = datetime.strptime(index_date, "%d %b %Y").date()
        require(event <= indexed, "described event after indexed filing")
        selected.append({"indexDataRow": position, "formCode": form, "filingDateAsIndexed": indexed.isoformat(),
                         "distinctDateAsDescribed": event.isoformat(), "distinctDateRole": FILING_TYPES[form]})
    require(len({(r["formCode"], r["distinctDateAsDescribed"]) for r in selected}) == len(selected),
            "confirmation/event dates are not distinct as reviewed")
    return {"companyNumber": COMPANY, "companyNameAsIndexed": NAME,
            "pageIndexRows": idx.rows, "selectedAdministrativeFilingRows": selected}


def replay(directory):
    require({p.name for p in directory.iterdir()} == {"index.html"}, "unexpected capture files")
    original = (directory / "index.html").read_bytes()
    require(0 < len(original) <= 200_000, "unexpected original response length")
    return {
        "schemaVersion": 1, "capturedOnUtc": "2026-12-04", "publisher": "Companies House",
        "reuseGuidance": RIGHTS, "sourceGrain": "first public Companies House filing index page; no filing documents",
        "original": {"url": URL, "bytes": len(original), "sha256": hashlib.sha256(original).hexdigest(),
                     "locator": "table#fhTable; 1-based data rows excluding headings"},
        **project(original),
        "coverage": {"selectedRows": 3, "outOfScopePageRows": 22,
                     "filingBodiesVerified": 0, "ownershipOrFacilityObservationsAdded": 0, "runtimeRecordsAdded": 0},
    }


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("captures", type=Path)
    p.add_argument("--emit", action="store_true")
    args = p.parse_args()
    out = json.dumps(replay(args.captures), indent=2) + "\n"
    if args.emit:
        print(out, end="")
    else:
        require(out == (HERE / "receipt.json").read_text(), "pinned index changed; re-review required")
        print("Verified one Companies House page and three exact administrative filing-index dates")
