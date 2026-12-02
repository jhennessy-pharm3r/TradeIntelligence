"""Replay only the joint BEA/Census Q4 2025 FT900 Exhibit 8A Medical equipment row."""

import argparse
import calendar
from dataclasses import dataclass
from datetime import date
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess

from openpyxl import load_workbook

PART = "Part A: Seasonally Adjusted (by Commodity/Service)"
TITLE = "Exhibit 8. U.S. Imports of Goods by End-Use Category and Commodity"
ITEM = "Medical equipment"
GROUP = "Capital goods, except automotive"
BASIS = "(1) Detailed data are presented on a Census basis. The information needed to convert to a BOP basis is not available."
UNITS = "In millions of dollars. Details may not equal totals due to seasonal adjustment and rounding."
NOTES = "(-) Represents zero or less than one-half of measurement shown. (R) - Revised."
SOURCE_BASE = "https://www.bea.gov/sites/default/files/"
ISSUE_BASE = "https://www.bea.gov/news/2026/us-international-trade-goods-and-services-"
WORD_VALUATION = "CBP-appraised value of merchandise—generally, the price paid for merchandise for export to the United States."
WORD_EXCLUSIONS = "Import duties, freight, insurance, and other charges incurred in bringing merchandise to the United States are excluded."


@dataclass(frozen=True)
class Edition:
    month: int
    issued: str
    numbers: str
    issue_slug: str
    pdf_page: int
    pdf_valuation_page: int
    sheet_row: int
    pdf: tuple[int, str]
    xlsx: tuple[int, str]

    @property
    def annual(self):
        return self.month == 12

    def filename(self, ext):
        return f"trad{self.month:02}25.{ext}"

    def url(self, ext):
        return SOURCE_BASE + self.issued[:7] + "/" + self.filename(ext)


EDITIONS = (
    Edition(10, "2026-01-08", "CB 26–03, BEA 26–01", "october-2025", 23, 6, 111,
            (2869916, "42658d77365aa5eae6c8c868266251c85c2539b2c87a5da3f6599bf32e8bc3cd"),
            (384127, "4cb47b299fd4b6ad3c7d78a9df348188062298a91321d8e9643f8f245fedd1af")),
    Edition(11, "2026-01-29", "CB 26–18, BEA 26–07", "november-2025", 22, 5, 89,
            (3357775, "97f6793e52100ed3eeb67b46bf040e99b5badc457cc9e5dc618738fec08cb5a8"),
            (385291, "5404601e728b8b193b37dbaab6a4bf25cf552a235d69818dec11214afa953e01")),
    Edition(12, "2026-02-19", "CB 26–31, BEA 26–09", "december-and-annual-2025", 25, 8, 87,
            (2156270, "39b8845425b707380e7b4640b1b69992573b5fffb0049b53d866b4006fb6351c"),
            (647110, "f98f887573ffbecb9cc3795e7c4438651637f11b216473ada9d1b027b59a025b")),
)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def norm(value):
    return " ".join(str(value).split())


def verified(raw, pin):
    require((len(raw), hashlib.sha256(raw).hexdigest()) == pin, "source size or SHA-256 differs")
    return raw


def headers(e):
    return (
        (calendar.month_name[e.month], calendar.month_name[e.month - 1], "Monthly",
         *(("Annual",) if e.annual else ("Year-to-Date",)) * 3),
        ("2025", "2025 (R)", "Change", "2025", "2024", "Change"),
    )


def pdf_table(pages, e):
    page_lines = [[norm(row) for row in p.splitlines() if row.strip()] for p in pages]
    hits = [i for i, lines in enumerate(page_lines, 1) if TITLE in lines and PART in lines and any(l.startswith(ITEM + " ") for l in lines)]
    require(hits == [e.pdf_page], "wrong or ambiguous PDF Exhibit 8A")
    lines = page_lines[e.pdf_page - 1]
    row_pref = ITEM + " "
    rows = [i for i, l in enumerate(lines) if l.startswith(row_pref)]
    groups = [i for i, l in enumerate(lines) if l.startswith(GROUP + " ")]
    require(len(groups) == 1 and rows == [groups[0] + e.sheet_row - 81],
            "wrong, missing or duplicate PDF row within the capital-goods group")
    require(any(l.startswith(UNITS) for l in lines) and any(l.endswith(NOTES) for l in lines)
            and BASIS in lines, "wrong PDF units or notes")
    words, years = map(" ".join, headers(e))
    require(lines.count(words) == lines.count(years) == 1 and
            lines[lines.index(words) + 1:lines.index(words) + 3] == ["Item (1)", years],
            "wrong PDF period headings/revision marker")
    tokens = lines[rows[0]][len(row_pref):].split()
    require(len(tokens) == 6 and all(re.fullmatch(r"-?\d{1,3}(?:,\d{3})*", t) for t in tokens),
            "wrong PDF row cells")
    return tuple(int(t.replace(",", "")) for t in tokens)


def pdf_cells(raw, e):
    pages = subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                           capture_output=True, check=True).stdout.decode().split("\f")
    cover = norm(pages[0])
    issued = date.fromisoformat(e.issued)
    issued_label = f"{calendar.month_name[issued.month]} {issued.day}, {issued.year}"
    issue_label = "December and Annual 2025" if e.annual else f"{calendar.month_name[e.month]} 2025"
    require(issued_label in cover and e.numbers in cover
            and issue_label.casefold() in cover.casefold(), "wrong PDF issue header")
    valuation = pages[e.pdf_valuation_page - 1]
    # The BEA edition prints explanatory prose in two columns. Select the left
    # column of the valuation paragraph instead of combining unrelated sentences.
    lines = valuation.splitlines()
    anchors = [i for i, l in enumerate(lines)
               if l.startswith("For imports, the value reported is the CBP-appraised value")]
    require(len(anchors) == 1 and "Goods (Census basis)" in valuation, "wrong PDF valuation locator")
    start = anchors[0]
    text = norm(" ".join(re.split(r" {3,}", l.rstrip())[0] for l in lines[start:start + 5]))
    require(WORD_VALUATION in text and WORD_EXCLUSIONS in text, "wrong PDF valuation text")
    return pdf_table(pages, e)


def workbook_rows(rows, e):
    row = lambda i: rows[i - 1]
    matching = [i for i, cells in enumerate(rows, 1) if cells[0] == ITEM]
    require(matching == [e.sheet_row] and row(81)[0] == GROUP, "wrong or duplicate XLSX row")
    require((row(2)[0], row(3)[0], row(154)[0]) == (PART, TITLE, BASIS)
            and norm(row(4)[0]).startswith(UNITS) and norm(row(5)[0]).endswith(NOTES),
            "wrong XLSX scope or notes")
    words, years = headers(e)
    require(tuple(map(norm, row(6))) == ("Item (1)", *words)
            and tuple(map(norm, row(7)[1:])) == years, "wrong XLSX period headings/revision marker")
    v = row(e.sheet_row)[1:]
    require(len(v) == 6 and all(type(x) is int for x in v), "noninteger or missing XLSX cell")
    return v


def xlsx_cells(raw, e):
    book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True, keep_links=False)
    try:
        require(book.sheetnames.count("8") == 1, "missing sheet 8")
        return workbook_rows(list(book["8"].iter_rows(max_col=7, values_only=True)), e)
    finally:
        book.close()


def matched(pdf, workbook):
    require(pdf == workbook, "PDF and XLSX disagree; no value admitted")
    return pdf


def record(e, values):
    words, years = headers(e)
    months = (f"2025-{e.month:02}", f"2025-{e.month - 1:02}")
    if e.annual:
        intervals = (*months, None, "2025", "2024", None)
    else:
        intervals = (*months, None, months[0], f"2024-{e.month:02}", None)
    columns = [{"label": f"{word} {year}", "period": period, "value": value}
               for word, year, period, value in zip(words, years, intervals, values, strict=True)]
    return {
        "issuePeriod": months[0],
        "issued": e.issued,
        "publisherIssueUrl": ISSUE_BASE + e.issue_slug,
        "periodGrain": "annual" if e.annual else "year-to-date",
        "columns": columns,
        "sources": [
            {"format": "PDF", "url": e.url("pdf"), "bytes": e.pdf[0], "sha256": e.pdf[1],
             "locator": f"PDF page {e.pdf_page}, Exhibit 8 Part A; explanatory notes PDF page {e.pdf_valuation_page}"},
            {"format": "XLSX", "url": e.url("xlsx"), "bytes": e.xlsx[0], "sha256": e.xlsx[1],
             "locator": f"Sheet 8, A{e.sheet_row}:G{e.sheet_row}; periods and notes A2:G7, basis A154"},
        ],
    }


def replay(directory):
    records = []
    for e in EDITIONS:
        pdf = verified((directory / e.filename("pdf")).read_bytes(), e.pdf)
        xlsx = verified((directory / e.filename("xlsx")).read_bytes(), e.xlsx)
        records.append(record(e, matched(pdf_cells(pdf, e), xlsx_cells(xlsx, e))))
    return {
        "schema": "ft900-historical-editions-q4-2025-v1",
        "scope": {"market": "United States national imports", "item": ITEM, "group": GROUP,
                  "publishers": ["U.S. Census Bureau", "U.S. Bureau of Economic Analysis"],
                  "basis": "Census basis, seasonally adjusted", "units": "millions of U.S. dollars",
                  "valuation": "CBP-appraised merchandise value, excluding import duties, freight, insurance and other import charges.",
                  "editionTreatment": "Each historical issue stands alone; as printed, potentially rounded, not recomputed or combined as one revised series.",
                  "notEvidenceOf": ["company", "product", "HTS", "origin or destination", "shipment", "payable duty", "current estimate"]},
        "counts": {"fixedIssues": 3, "originalFiles": 6, "matchedPublishedCells": 18},
        "issues": records,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path)
    parser.add_argument("--check", type=Path)
    args = parser.parse_args()
    data = (json.dumps(replay(args.originals), indent=2, ensure_ascii=False) + "\n").encode()
    if args.check:
        require(args.check.read_bytes() == data, "checked receipt differs from original replay")
        print("3 issues, 6 pinned originals, 18 exact PDF/XLSX cells; receipt matches")
    else:
        print(data.decode(), end="")


if __name__ == "__main__":
    main()
