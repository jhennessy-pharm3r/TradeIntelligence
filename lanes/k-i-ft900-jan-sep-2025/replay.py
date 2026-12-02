"""Replay only the joint BEA/Census January–September 2025 FT900 Exhibit 8A Medical equipment row."""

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
NOTES = "(-) Represents zero or less than one-half of measurement shown."
REVISED = "(R) - Revised."
ANNUAL_NOTICE = "statistics on trade in goods are revised beginning with 2020"
SOURCE_BASE = "https://www.bea.gov/sites/default/files/"
ISSUE_BASE = "https://www.bea.gov/news/2025/us-international-trade-goods-and-services-"
WORD_VALUATION = "CBP-appraised value of merchandise—generally, the price paid for merchandise for export to the United States."
WORD_EXCLUSIONS = "Import duties, freight, insurance, and other charges incurred in bringing merchandise to the United States are excluded."


@dataclass(frozen=True)
class Edition:
    month: int
    issued: str
    numbers: str
    pdf_page: int
    pdf_valuation_page: int
    sheet_row: int
    pdf: tuple[str, int, str]
    xlsx: tuple[str, int, str]

    def file(self, ext):
        return self.pdf if ext == "pdf" else self.xlsx

    def url(self, ext):
        return SOURCE_BASE + self.issued[:7] + "/" + self.file(ext)[0]


EDITIONS = (
    Edition(1, "2025-03-06", "CB 25–34, BEA 25–07", 24, 7, 108,
            ("trad0125.pdf", 2301361,
             "d1f2d5b75c5f438f8ef8096421e93afd0cb2e874ac0c39e082c1e9c1f5818428"),
            ("trad0125.xlsx", 332452,
             "6e7943c0a6a2fbc482589d327b3a4938f20409ed32cc8231f16d71f3cd44c4df")),
    Edition(2, "2025-04-03", "CB 25–51, BEA 25–14", 23, 6, 83,
            ("trad0225.pdf", 3038365,
             "285f0abc3034e29758a1885d872fcff228a90f698f77e9ac99be588e4bfa70bb"),
            ("trad0225.xlsx", 366675,
             "79f6243e44d1b7b658b69973f4b2deb68614196a769f8f25913a91444d431d76")),
    Edition(3, "2025-05-06", "CB 25–66, BEA 25–17", 23, 6, 113,
            ("trad0325.pdf", 2472297,
             "14cd8c4d5bd814fe1b4c87bafc4f190c8b9aac347d09401f7908c762293d1e1d"),
            ("trad0325.xlsx", 1225862,
             "ab44efbec068b9cdf1254bd671d04bb8a5bdacf7680f853ad49990fe2ed4b5d0")),
    Edition(4, "2025-06-05", "CB 25–84, BEA 25–20", 24, 7, 96,
            ("trad0425.pdf", 2545884,
             "67909d5333ca0a6a30ddf53447aab6eac1a2288cc142422c6984e6f2f898f42b"),
            ("trad0425.xlsx", 1242113,
             "7aeee89e64497d20a20b8164f44db60a429d5c21614c5c424938ff1fb73370ca")),
    Edition(5, "2025-07-03", "CB 25–102, BEA 25–28", 22, 5, 88,
            ("trad0525.pdf", 3053755,
             "d774ec2af703284209daa3b82a42cbeedb482e3542f026140b40ba2496fe1bbd"),
            ("trad0525.xlsx", 1213164,
             "6d3e86af85d416f914c3e9e32fbc2fc6bfd65953e9bf4bbc329280c19f496eec")),
    Edition(6, "2025-08-05", "CB 25–118, BEA 25–33", 22, 5, 94,
            ("trad0625_0.pdf", 2115264,
             "95fbc3091876dedb0e06a74988fd2203f51f6fe102f30ed3ff9c8955145312f0"),
            ("trad0625_0.xlsx", 382385,
             "b9a6a1c35393b340b3f096913ae27a8fbb8f13d753c006cfadc933ab0fad47b1")),
    Edition(7, "2025-09-04", "CB 25–135, BEA 25–37", 23, 6, 91,
            ("trad0725.pdf", 2700028,
             "43658781ab5d5013b6eea298af8adc59f8efde2df8e3542f4d040205c4c7a7c3"),
            ("trad0725.xlsx", 347497,
             "27af395609da78b9c501a3f91d6647df4cad1e1bc59b173f4c80fa0190932ab5")),
    Edition(8, "2025-11-19", "CB 25–153, BEA 25–44", 22, 5, 84,
            ("trad0825.pdf", 3294373,
             "24b57d5642c665927fcf1b8926acc18a4adc6ad0bddee309f31dbf2760ce5209"),
            ("trad0825.xlsx", 368762,
             "07b159f7258d1a09ffb377fc569c39eb06479df6568cfcc5eed4794d48236002")),
    Edition(9, "2025-12-11", "CB 25–160, BEA 25–47", 22, 5, 87,
            ("trad0925.pdf", 1958477,
             "dfd6fe66cb35c1595c80b5908585604279fa82d12dff41109f957c3053cc7cfb"),
            ("trad0925.xlsx", 345193,
             "32220e9bc4e33c178807d50afd5593cb6ebbab465dcce5af43634cde26cf94f0")),
)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def norm(value):
    return " ".join(str(value).split())


def verified(raw, pin):
    require((len(raw), hashlib.sha256(raw).hexdigest()) == pin[1:], "source size or SHA-256 differs")
    return raw


def headers(e):
    previous = 12 if e.month == 1 else e.month - 1
    prior_year = "2024" if e.month == 1 else "2025"
    prior_marker = "" if e.month == 4 else " (R)"
    compare_ytd = "2024 (R)" if e.month == 1 else "2024"
    return (
        (calendar.month_name[e.month], calendar.month_name[previous], "Monthly",
         "Year-to-Date", "Year-to-Date", "Year-to-Date"),
        ("2025", prior_year + prior_marker, "Change", "2025", compare_ytd, "Change"),
    )


def has_notes(line, e):
    return line.endswith(NOTES + (" " + REVISED if e.month != 4 else ""))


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
    require(any(l.startswith(UNITS) for l in lines) and any(has_notes(l, e) for l in lines)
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
    issue_label = f"{calendar.month_name[e.month]} 2025"
    require(issued_label in cover and e.numbers in cover
            and issue_label.casefold() in cover.casefold(), "wrong PDF issue header")
    if e.month == 4:
        require(ANNUAL_NOTICE in norm(pages[4]), "April PDF annual revision notice is missing")
    valuation = pages[e.pdf_valuation_page - 1].replace("‐", "-")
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
            and norm(row(4)[0]).startswith(UNITS) and has_notes(norm(row(5)[0]), e),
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
    current = f"2025-{e.month:02}"
    previous = "2024-12" if e.month == 1 else f"2025-{e.month - 1:02}"
    intervals = (current, previous, None, current, f"2024-{e.month:02}", None)
    columns = [{"label": f"{word} {year}", "period": period, "value": value}
               for word, year, period, value in zip(words, years, intervals, values, strict=True)]
    return {
        "issuePeriod": current,
        "issued": e.issued,
        "releaseIds": e.numbers.split(", "),
        "publisherIssueUrl": ISSUE_BASE + calendar.month_name[e.month].lower() + "-2025",
        "periodGrain": "year-to-date",
        **({"annualRevisionNoticePdfPage": 5} if e.month == 4 else {}),
        "columns": columns,
        "sources": [
            {"format": "PDF", "url": e.url("pdf"), "bytes": e.pdf[1], "sha256": e.pdf[2],
             "locator": f"PDF page {e.pdf_page}, Exhibit 8 Part A; explanatory notes PDF page {e.pdf_valuation_page}"},
            {"format": "XLSX", "url": e.url("xlsx"), "bytes": e.xlsx[1], "sha256": e.xlsx[2],
             "locator": f"Sheet 8, A{e.sheet_row}:G{e.sheet_row}; periods and notes A2:G7, basis A154"},
        ],
    }


def replay(directory):
    records = []
    for e in EDITIONS:
        pdf = verified((directory / e.pdf[0]).read_bytes(), e.pdf)
        xlsx = verified((directory / e.xlsx[0]).read_bytes(), e.xlsx)
        records.append(record(e, matched(pdf_cells(pdf, e), xlsx_cells(xlsx, e))))
    return {
        "schema": "ft900-historical-editions-jan-sep-2025-v1",
        "scope": {"market": "United States national imports", "item": ITEM, "group": GROUP,
                  "publishers": ["U.S. Census Bureau", "U.S. Bureau of Economic Analysis"],
                  "basis": "Census basis, seasonally adjusted", "units": "millions of U.S. dollars",
                  "valuation": "CBP-appraised merchandise value, excluding import duties, freight, insurance and other import charges.",
                  "editionTreatment": "Each historical issue stands alone; as printed, potentially rounded, not recomputed or combined as one revised series.",
                  "notEvidenceOf": ["company", "product", "HTS", "origin or destination", "shipment", "payable duty", "current estimate"]},
        "counts": {"fixedIssues": 9, "originalFiles": 18, "matchedPublishedCells": 54},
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
        print("9 issues, 18 pinned originals, 54 exact PDF/XLSX cells; receipt matches")
    else:
        print(data.decode(), end="")


if __name__ == "__main__":
    main()
