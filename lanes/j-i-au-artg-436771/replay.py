"""Replay the bounded administrative fields from an exact Australian TGA Public Summary."""
from __future__ import annotations

import argparse
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

TITLE = "Instrument/analyser IVDs"
SPONSOR = "Diagnostica Stago Pty Ltd"
MANUFACTURER = "Tcoag Ireland Ltd"
ID = "436771"
NEGATIVE = "413010"
BASE = "https://www.ebs.tga.gov.au/servlet/xmlmillr6?actionid=1&agid=(PrintDetailsPublic)&dbid=ebs/PublicHTML/pdfStore.nsf&docid="
CAPTURES = (
    ("set-1/artg-436771.pdf", 851116, "dbc4b1f4909057261f88699d6614a2f36c98570777684c162b5359ed3f6c8ceb"),
    ("set-2/artg-436771.pdf", 851114, "d1a8d3ae310dfbb4189752bc93b40f97215d7cc4ab163daf9823cf08a61b90e2"),
    ("negative-413010.pdf", 851139, "b8fcd74c871367ef16992f25d7de95c02f035222f1653a82412e281909cad50c"),
)


def require(cond, message):
    if not cond:
        raise ValueError(message)


def exact_one(pattern, lines, label):
    hits = [m for line in lines if (m := re.fullmatch(pattern, line))]
    require(len(hits) == 1, f"Expected one exact {label} row")
    return hits[0]


def locator_id(lines):
    header = exact_one(r"\s*Summary for ARTG Entry:\s+([0-9]{6})\s+(.*?)\s*", lines, "registry header")
    return header[1], header[2]


def project(text):
    lines = text.splitlines()
    require(next((line.strip() for line in lines if line.strip()), "") == "Public Summary", "Expected Public Summary title")
    key, caption = locator_id(lines)
    require(key == ID, "Wrong ARTG identifier even if caption matches")
    require(caption == f"{SPONSOR} - {TITLE}", "Unexpected exact registry caption")
    sponsor = exact_one(r"\s*Sponsor\s{2,}(.+?)\s*", lines, "Sponsor")[1]
    require(sponsor == SPONSOR, "Unexpected exact sponsor")
    starts = [i for i, line in enumerate(lines) if line.strip() == "Manufacturers"]
    ends = [i for i, line in enumerate(lines) if line.strip() == "Products"]
    require(len(starts) == len(ends) == 1 and starts[0] < ends[0], "Unexpected source table boundary")
    first_columns = [re.split(r"\s{2,}", line.strip(), 1)[0] for line in lines[starts[0]+1:ends[0]]]
    require(first_columns.count(MANUFACTURER) == 1, "Unexpected exact as-filed manufacturer row")
    require(sum(MANUFACTURER in line for line in lines[starts[0]+1:ends[0]]) == 1,
            "Ambiguous manufacturer row")

    def iso(day):
        return datetime.strptime(day, "%d/%m/%Y").date().isoformat()

    start_date = exact_one(r"\s*ARTG Start Date\s+(\d{1,2}/\d{2}/\d{4})\s*", lines, "ARTG Start Date")[1]
    effective_date = exact_one(r"\s*.+?\s{2,}Effective Date\s+(\d{1,2}/\d{2}/\d{4})\s*",
                               lines[ends[0]+1:], "product table Effective Date")[1]
    production = exact_one(r"\s*Page 1 of 1\s+Produced at (\d{2}\.\d{2}\.\d{4}) at \d{2}:\d{2}:\d{2} (AEDT)\s*",
                           lines, "report production footer")
    require(iso(start_date) == iso(effective_date) == "2024-01-23", "Source date anchors changed")
    return {
        "artgId": key,
        "productLabelAsReported": TITLE,
        "rolesAsReported": {"Sponsor": sponsor, "Manufacturers": MANUFACTURER},
        "artgStartDate": iso(start_date),
        "productsTableEffectiveDate": iso(effective_date),
        "reportProductionDayAsDisplayed": datetime.strptime(production[1], "%d.%m.%Y").date().isoformat(),
        "reportProductionTimezoneAsDisplayed": production[2],
    }


def get_text(path: Path, length: int, digest: str):
    b = path.read_bytes()
    require(b.startswith(b"%PDF-") and len(b) == length and sha256(b).hexdigest() == digest,
            "Unreviewed original bytes; do not auto-repin generated report")
    info = subprocess.check_output(["pdfinfo", str(path)], encoding="utf-8")
    require(re.search(r"(?m)^Pages:\s+1\s*$", info), "Expected exactly one physical page")
    return subprocess.check_output(["pdftotext", "-layout", "-f", "1", "-l", "1", str(path), "-"],
                                   encoding="utf-8")


def replay(folder: Path):
    texts = [get_text(folder / name, n, digest) for name, n, digest in CAPTURES]
    a, b = (project(text) for text in texts[:2])
    require(a == b and a["reportProductionDayAsDisplayed"] == "2026-12-02",
            "Allowlisted projection differed across exact captures")
    require(locator_id(texts[2].splitlines()) == (NEGATIVE, f"{SPONSOR} - {TITLE}"),
            "Expected exact different ARTG ID with the same caption")
    return {
        "schema": "au-artg-public-summary-admin-v1",
        "capturedOnUtc": "2026-12-02",
        "publisher": "Commonwealth of Australia, Therapeutic Goods Administration",
        "source": {
            "name": "Public Summary",
            "url": BASE + ID,
            "locator": "Physical p.1, ARTG header, Sponsor, ARTG Start Date, Manufacturers name column, Products Effective Date and report footer",
            "captures": [{"file": file, "bytes": n, "sha256": digest} for file, n, digest in CAPTURES[:2]],
            "matchingRawBytes": False,
            "matchingSelectedFacts": True,
        },
        "selected": a,
        "negativeControl": {
            "artgId": NEGATIVE, "url": BASE + NEGATIVE, "physicalPage": 1, "sameCaptionDifferentKey": True,
            "file": CAPTURES[2][0], "bytes": CAPTURES[2][1], "sha256": CAPTURES[2][2],
        },
        "coverage": {"selectedRegistryEntries": 1, "newCanonicalFindings": 0},
        "limits": [
            "The ARTG start field, the effective date shown in the Products table, and generation day are separate fields.",
            "The published caption is not a model, SKU, REF, DI, product count or a join to another regulator.",
            "As-reported roles only; no current status, approval, required actions, legal advice, ownership, site, partner or trade conclusion.",
            "No addresses, contacts, production methods, specifications, raw PDF or text beyond minimal identifying facts.",
        ],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    print(json.dumps(replay(parser.parse_args().originals), ensure_ascii=False, indent=2))
