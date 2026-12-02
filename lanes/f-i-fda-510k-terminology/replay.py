#!/usr/bin/env python3
"""Replay the selected FDA reference fields from two exact originals. No decision records."""
from __future__ import annotations

import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess

SOURCES = (
    ("fda-layout.html", "https://www.fda.gov/medical-devices/510k-clearances/file-layout-releasable-510ks",
     33869, "5a6337a697c4bfdf4afdaf83b020ef8d5f4235fb6e6de94a68154cc27cfae432",
     "Main content, File Layout for Releasable 510(k)s; format dateline, field-order list and Substantially Equivalent Codes block"),
    ("openfda-fields.pdf", "https://open.fda.gov/fields/deviceclearance_reference.pdf",
     54523, "29a58040fa83d41c38dc4f1c8614de3d36a6874aaadad8f0d9b55ec5803f3dca",
     "Physical page 1, k_number, date_received, decision_date and decision_code rows"),
)
SCHEMA = "fda-510k-record-reading-reference-v1"


def require(ok: bool, error: str) -> None:
    if not ok:
        raise ValueError(error)


def only(lines: list[str], text: str) -> int:
    found = [i for i, line in enumerate(lines) if line == text]
    require(len(found) == 1, f"Expected one exact source anchor: {text}")
    return found[0]


class MainParagraphs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.main = False
        self.depth = 0
        self.paragraph = None
        self.main_count = 0
        self.lines = []

    def handle_starttag(self, tag, attrs):
        if tag == "div":
            if dict(attrs).get("role") == "main":
                self.main_count += 1
                self.main = True
            if self.main:
                self.depth += 1
        if self.main and tag == "p":
            self.paragraph = []

    def handle_endtag(self, tag):
        if self.main and tag == "p" and self.paragraph is not None:
            self.lines.append(" ".join("".join(self.paragraph).split()))
            self.paragraph = None
        if self.main and tag == "div":
            self.depth -= 1
            if self.depth == 0:
                self.main = False

    def handle_data(self, text):
        if self.paragraph is not None:
            self.paragraph.append(text)


def layout_facts(data: bytes) -> dict:
    page = MainParagraphs()
    page.feed(data.decode("utf-8", errors="strict"))
    require(page.main_count == 1, "Missing or duplicate main content")
    lines = page.lines
    vintage = only(lines, "(Format Updated 3/08/2023)")
    key = only(lines, "510(K) NUMBER")
    received = only(lines, "DATE RECEIVED")
    decision = only(lines, "DECISION DATE")
    decision_code = only(lines, "DECISION")
    start = only(lines, "510(k) DECISION CODES Substantially Equivalent Codes")
    end = only(lines, "Non-Substantially Equivalent Codes")
    exact = only(lines, "SE Substantially Equivalent")
    require(vintage < key < received and received + 1 == decision and decision + 1 == decision_code
            and decision_code < start < exact < end, "Wrong layout block or field order")
    require(sum(bool(re.match(r"SE\s", line)) for line in lines[start+1:end]) == 1,
            "Ambiguous SE short code in format block")
    return {
        "source": "fda-layout.html",
        "displayedFormatUpdatedOn": "2023-03-08",
        "recordLocatorField": "510(K) NUMBER",
        "separateFieldsAsPrinted": ["DATE RECEIVED", "DECISION DATE", "DECISION"],
        "selectedLiteralCode": {"code": "SE", "labelAsPrinted": "Substantially Equivalent"},
    }


def pdf_facts(text: str, metadata: str) -> dict:
    require(re.search(r"(?m)^Pages:\s+1\s*$", metadata) is not None,
            "Expected one PDF physical page")
    require(re.search(r"(?m)^CreationDate:\s+D:20200504155632Z00'00'\s*$", metadata) is not None,
            "Expected original PDF embedded creation timestamp")
    lines = [" ".join(s.split()) for s in text.splitlines()]
    layout_keys = [re.match(r"(\w+) string (.+)", line) for line in lines]
    by_name = {}
    for i, m in enumerate(layout_keys):
        if m and m[1] in ("k_number", "decision_code", "decision_description", "date_received", "decision_date"):
            require(m[1] not in by_name, "Duplicate exact PDF field")
            by_name[m[1]] = (i, m[2])
    require(set(by_name) == {"k_number", "decision_code", "decision_description", "date_received", "decision_date"},
            "Missing exact PDF field")
    require(by_name["k_number"][1].startswith("FDA-assigned premarket notification number"),
            "Unexpected notification identifier semantics")
    require(by_name["date_received"][1] == "Date that the FDA Document Control Center received the submission."
            and by_name["decision_date"][1] == "This is the date on which FDA rendered a final decision on a 510(k) submission.",
            "Received and decision date did not match their exact FDA rows")
    start = by_name["decision_code"][0]
    end = by_name["decision_description"][0]
    require(start < end and by_name["decision_code"][1].startswith("Four letter codes"),
            "Unexpected decision code row")
    block = lines[start+1:end]
    labels = {code: label for code, label in (("SESE", "Substantially Equivalent"), ("SESR", "Potential Recall"))}
    candidates = [m for line in block if (m := re.fullmatch(r"([A-Z]+) = (.+)", line))]
    require(not any(m[1] == "SE" for m in candidates), "Bare SE is not defined in this exact PDF row")
    for code, label in labels.items():
        require([m[2] for m in candidates if m[1] == code] == [label], "Unexpected selected code label")
    return {
        "source": "openfda-fields.pdf",
        "printedPublicationDate": None,
        "embeddedCreationDateUtc": "2020-05-04",
        "physicalPage": 1,
        "recordLocatorField": "k_number",
        "dateFields": {
            "date_received": "FDA received the submission",
            "decision_date": "FDA made the submission decision",
        },
        "selectedLiteralCodes": [{"code": code, "labelAsPrinted": label} for code, label in labels.items()],
        "bareSeDefinedInCapturedDecisionCodeRow": False,
    }


def replay(originals: Path) -> dict:
    sources = []
    for filename, url, size, digest, locator in SOURCES:
        data = (originals / filename).read_bytes()
        require(len(data) == size and hashlib.sha256(data).hexdigest() == digest, f"Original bytes do not match {filename}")
        sources.append({
            "fileName": filename, "url": url, "byteLength": size, "sha256": digest,
            "locator": locator, "publisher": "U.S. Food and Drug Administration",
        })
    pdf = str(originals / SOURCES[1][0])
    text = subprocess.check_output(["pdftotext", "-f", "1", "-l", "1", "-layout", pdf, "-"], encoding="utf-8")
    info = subprocess.check_output(["pdfinfo", "-rawdates", pdf], encoding="utf-8")
    return {
        "schema": SCHEMA,
        "capturedOnUtc": "2026-12-02",
        "sources": sources,
        "archiveFormat": layout_facts((originals / SOURCES[0][0]).read_bytes()),
        "apiFieldsReference": pdf_facts(text, info),
        "recordGrain": "One FDA premarket submission record, keyed by notification number; no item or event records were ingested.",
        "scopeLimits": [
            "Literal codes belong to the identified documentation and field; a bare code with no known source is not resolved.",
            "No generic prefixing, suffixing or recoding; selected PDF codes and the archive-format shorthand are not a crosswalk.",
            "A potential-recall label in a decision-code reference is not a recall record or FDA enforcement action.",
            "Format-update, embedded file-creation, capture, submission receipt and FDA decision are separate dates.",
            "No present status, legal advice, regulatory obligations, applicant role, device linkage or trade conclusions.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("originals", type=Path)
    args = parser.parse_args()
    print(json.dumps(replay(args.originals), ensure_ascii=False, indent=2))
