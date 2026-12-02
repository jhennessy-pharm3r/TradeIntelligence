"""Replay one exact FT900 imports row from verified local Census originals."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

from openpyxl import load_workbook

BASE = "https://www.census.gov/foreign-trade/Press-Release/ft900/"
PDF = ("ft900_2608.pdf", 1824760, "77f2632c996c1545827eac6be06fc0f0f730876f8711afb4a1f001f9c1ea2826")
ZIP = ("ft900xlsx_2608.zip", 7113830, "81b496ab7bee5b548e71df83fbf7de0ec2670d1e143f64733ec9c5a3932fdb01")
MEMBER = ("exh8.xlsx", 479145, "02270018f2c70c6188a5192c912bba92efa0419c6d2894048cb2ea6366201f6b")
PART = "Part A: Seasonally Adjusted (by Commodity/Service)"
TITLE = "Exhibit 8. U.S. Imports of Goods by End-Use Category and Commodity"
GROUP = "Capital goods, except automotive"
ITEM = "Medical equipment"
VALUES = (5645, 5139, 507, 42265, 44973, -2709)
HEADER_1 = "August July Monthly Year-to-Date Year-to-Date Year-to-Date"
HEADER_2 = "2026 2026 (R) Change 2026 2025 Change"
FOOTNOTE = "(1) Detailed data are presented on a Census basis. The information needed to convert to a BOP basis is not available."
ROUNDING = "In millions of dollars. Details may not equal totals due to seasonal adjustment and rounding."
BASIS_NOTE = (
    "For imports, the value reported is the CBP-appraised value of merchandise—generally, "
    "the price paid for merchandise for export to the United States. Import duties, freight, "
    "insurance, and other charges incurred in bringing merchandise to the United States "
    "are excluded. The exception is Exhibit 17a, which shows CIF import value."
)
PUBLISHERS = ["U.S. Census Bureau", "U.S. Bureau of Economic Analysis"]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verified(data, identity):
    name, size, sha = identity
    require(len(data) == size and hashlib.sha256(data).hexdigest() == sha, f"{name}: exact source fingerprint mismatch")
    return data


def norm(s):
    return " ".join(s.split())


def verify_values(values):
    require(all(type(v) is int for v in values) and values == VALUES, "exact as-published six values mismatch")
    return values


def pdf_values(cover, notes, table):
    require("U.S. INTERNATIONAL TRADE IN GOODS AND SERVICES, AUGUST 2026" in norm(cover)
            and "FOR RELEASE AT 8:30 AM EDT, TUESDAY, OCTOBER 6, 2026" in norm(cover)
            and "Release Number: CB 26-160, BEA 26-44" in norm(cover), "PDF release vintage mismatch")
    require("Goods (Census Basis)" in norm(notes) and BASIS_NOTE in norm(notes), "PDF valuation scope mismatch")
    lines = [norm(line) for line in table.splitlines() if line.strip()]
    require(lines[:3] == ["- 10 -", PART, TITLE], "PDF Exhibit 8 location mismatch")
    require(ROUNDING in norm(table) and "(R) - Revised." in norm(table)
            and FOOTNOTE in norm(table), "PDF unit, revision or accounting basis mismatch")
    require(lines.count(HEADER_1) == 1 and lines.count(HEADER_2) == 1
            and lines.index(HEADER_2) == lines.index(HEADER_1) + 2
            and lines[lines.index(HEADER_1) + 1] == "Item (1)", "PDF period headers mismatch")
    matches = [(i, line) for i, line in enumerate(lines) if line == ITEM or line.startswith(ITEM + " ")]
    groups = [i for i, line in enumerate(lines) if line.startswith(GROUP + " ")]
    require(len(matches) == 1 and len(groups) == 1
            and matches[0][0] == groups[0] + 5, "PDF row not unique at reviewed position")
    row = matches[0][1][len(ITEM):].split()
    require(len(row) == 6 and all(re.fullmatch(r"-?\d{1,3}(?:,\d{3})*", v) for v in row),
            "PDF value token mismatch")
    return verify_values(tuple(int(v.replace(",", "")) for v in row))


def extract_pdf(pdf):
    def page(number):
        return subprocess.run(
            ["pdftotext", "-f", str(number), "-l", str(number), "-enc", "UTF-8", "-layout", "-", "-"],
            input=pdf, stdout=subprocess.PIPE, check=True, timeout=30,
        ).stdout.decode("utf-8")
    return pdf_values(page(1), page(5), page(29))


def workbook_values(ws):
    def cells(row, first, last):
        return tuple(ws[f"{col}{row}"].value for col in "ABCDEFG"[first:last])
    require(ws.title == "8" and ws["A2"].value == PART and ws["A3"].value == TITLE,
            "workbook sheet/exhibit mismatch")
    require(ROUNDING in ws["A4"].value and "(R) - Revised." in ws["A5"].value
            and ws["A154"].value == FOOTNOTE, "workbook unit, revision or accounting basis mismatch")
    require(tuple(norm(v) for v in cells(6, 0, 7)) ==
            ("Item (1)", "August", "July", "Monthly", "Year-to-Date", "Year-to-Date", "Year-to-Date")
            and cells(7, 1, 7) == (2026, "2026 (R)", "Change", 2026, 2025, "Change"),
            "workbook period headers mismatch")
    matching_rows = [r for r, (v,) in enumerate(ws.iter_rows(min_col=1, max_col=1, values_only=True), 1) if v == ITEM]
    require(ws["A81"].value == GROUP and matching_rows == [86], "workbook row not unique at reviewed position")
    return verify_values(cells(86, 1, 7))


def extract_workbook(zip_bytes):
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as archive:
        require(archive.namelist().count(MEMBER[0]) == 1, "workbook member not unique")
        member = verified(archive.read(MEMBER[0]), MEMBER)
    # Read publisher-supplied data only. Do not load or follow external links.
    book = load_workbook(io.BytesIO(member), read_only=True, data_only=True, keep_links=False)
    try:
        require(book.sheetnames == ["8"], "workbook sheet set mismatch")
        return workbook_values(book["8"])
    finally:
        book.close()


def provenance(identity):
    name, size, sha = identity
    return {"url": BASE + name, "bytes": size, "sha256": sha}


def receipt(directory):
    pdf = extract_pdf(verified((directory / PDF[0]).read_bytes(), PDF))
    xlsx = extract_workbook(verified((directory / ZIP[0]).read_bytes(), ZIP))
    require(pdf == xlsx, "same-release PDF and XLSX values disagree")
    return {
        "schemaVersion": 1,
        "verifiedOn": "2026-12-02",
        "grain": "one nationwide U.S. goods-import end-use aggregate row in one historical release",
        "publishers": PUBLISHERS,
        "release": {"title": "U.S. International Trade in Goods and Services, August 2026",
                    "statisticalMonth": "2026-08", "publishedDate": "2026-10-06",
                    "censusId": "CB 26-160", "beaId": "BEA 26-44"},
        "sources": {
            "pdf": {**provenance(PDF), "pdfPage": 29, "printedPage": 10,
                    "exhibit": 8, "part": "A", "releasePdfPage": 1, "valuationPdfPage": 5,
                    "section": GROUP},
            "xlsxZip": {**provenance(ZIP), "member": MEMBER[0], "memberBytes": MEMBER[1],
                        "memberSha256": MEMBER[2], "sheet": "8", "cells": "A86:G86",
                        "headerCells": "A6:G7", "censusBasisCell": "A154",
                        "relationToPdf": "same statistical release, alternate official format"},
        },
        "unit": "millions of U.S. dollars",
        "seasonallyAdjusted": True,
        "accountingBasis": "Census basis (not balance of payments)",
        "valuationBasis": "CBP-appraised merchandise value, excluding import duties, freight, insurance and other import charges",
        "row": {
            "item": ITEM,
            "columns": [
                {"printedLabel": "August 2026", "period": "2026-08", "value": pdf[0]},
                {"printedLabel": "July 2026 (R)", "period": "2026-07", "revisedMarkerPrinted": True, "value": pdf[1]},
                {"printedLabel": "Monthly Change", "value": pdf[2]},
                {"printedLabel": "Year-to-Date 2026", "through": "2026-08", "value": pdf[3]},
                {"printedLabel": "Year-to-Date 2025", "through": "2025-08", "value": pdf[4]},
                {"printedLabel": "Year-to-Date Change", "value": pdf[5]},
            ],
        },
        "coverage": {"admittedRows": 1, "matchingFormats": 2, "additionalRowsAdmitted": 0},
        "limits": [
            "Fixed historical vintage; August may be revised in later releases. Not a current estimate.",
            "Use the as-published values; do not recompute changes from independently rounded display cells.",
            "No company, product, country of origin, destination market, HTS, shipment, tariff or cost inference.",
        ],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("originals", type=Path, help="directory with the fixed public PDF and ZIP")
    parser.add_argument("--check", type=Path, help="fail if generated UTF-8 JSON differs from this receipt")
    args = parser.parse_args()
    out = json.dumps(receipt(args.originals), ensure_ascii=False, indent=2) + "\n"
    if args.check:
        require(args.check.read_bytes() == out.encode(), "committed receipt differs from original replay")
    else:
        print(out, end="")


if __name__ == "__main__":
    main()
