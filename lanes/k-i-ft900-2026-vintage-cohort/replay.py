"""Replay the nine fixed January–September 2026 FT900 Exhibit 8A Medical equipment rows.

This is an offline parser. Obtain each original separately from the Census
historical release index. It does not fetch files or reuse newer replacements.
"""
import argparse
from calendar import month_name
from datetime import date
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

from openpyxl import load_workbook

BASE = "https://www.census.gov/foreign-trade/Press-Release/ft900/"
INDEX = "https://www.census.gov/foreign-trade/Press-Release/ft900_index.html"
ITEM = "Medical equipment"
GROUP = "Capital goods, except automotive"
PART = "Part A: Seasonally Adjusted (by Commodity/Service)"
TITLE = "Exhibit 8. U.S. Imports of Goods by End-Use Category and Commodity"
PUBLISHERS = ["U.S. Census Bureau", "U.S. Bureau of Economic Analysis"]
FOOTNOTE = "(1) Detailed data are presented on a Census basis. The information needed to convert to a BOP basis is not available."
ROUNDING = "In millions of dollars. Details may not equal totals due to seasonal adjustment and rounding."
NOTE = "(R) - Revised."
VALUATION = ("For imports, the value reported is the CBP-appraised value of merchandise—generally, "
             "the price paid for merchandise for export to the United States. Import duties, freight, "
             "insurance, and other charges incurred in bringing merchandise to the United States are excluded. "
             "The exception is Exhibit 17a, which shows CIF import value.")
ANNUAL = "statistics on trade in goods are revised beginning with 2021"
MEMBER = "exh8.xlsx"
# Publication date, Census ID suffix, BEA ID suffix, PDF exhibit/valuation pages,
# sheet row, prior-month marker, prior-year YTD marker, size and SHA-256 triples
# (PDF, workbook ZIP, member).
PINS = [
    ("2026-03-12", 43, 14, 32, 8, 89, True, True,
     (1719702, "3c18b43ee3e6e91a9a90dc159ef44f33972745ea38b892ebbc77823b1bf418d9"),
     (7092622, "ce55f1b57a23feb8e7829331ea0972a02e22885b217199005b604bd65ea24339"),
     (479385, "d025fa954e4c80d342db28fa83093b236dbc0418625db2157a10038f1d9f6420")),
    ("2026-04-02", 58, 18, 31, 6, 86, True, False,
     (1741412, "96c04f834b91c12887264c81590e5bc614f4d6f6b6b2d3bcd9345365de79a2d0"),
     (7093325, "52717790c294293174e82bc330fa1b058ef1444a243be8a72fb3e172de9d9123"),
     (478516, "e29671d4cd673903136b6ca131ad3fb134d1281d8904eda088681284d6930799")),
    ("2026-05-05", 72, 23, 30, 6, 108, True, False,
     (1745935, "9f71de167044d2d4c5d3d81271a5311173be1e67c9eda4c52779b2bf8de22b72"),
     (7105700, "37f3b07097198211672cc2cf3b9a63c907bc993c5d47365589b6b3dd236538e9"),
     (478995, "a3f9fdbbf372214ebda2444b389f3a5744840710dcab88c28a0c10c59eadefda")),
    ("2026-06-09", 87, 26, 31, 7, 113, False, False,
     (1754536, "11947b2eed8dc87414cfc2ec89b73d7f01282a1d10c70452684b9736ee284b87"),
     (7109605, "daa668d792bb19e022b1b2ce54d5b466f465741b54b8f3f48d22b741cecad025"),
     (479039, "892aa9636e80674810813d0bba170a11ad0a3d43c91fcb742ba0580745f7569b")),
    ("2026-07-07", 111, 32, 29, 5, 95, True, False,
     (1798284, "9ab9737e0c84a679dec653de9ca1223de3004e0d0d074ef3a2dec33cb63c70ec"),
     (7111115, "4908379f891cdd8f12ab2cbf958cc85c2d84f643d20eb8f236f4d14976f6c09d"),
     (479108, "50b6d4e8ee6c708e6f297dd1536d93aa7e2a9f0cd07f47d1a2581105941387c0")),
    ("2026-08-04", 125, 37, 29, 5, 111, True, False,
     (1817223, "a67052e2f6f97dcd8a4fb46530464dc093eea26251b9ca153f658a09957e7eef"),
     (7111782, "114b468186861c064ccc71737edfdc2d58c5cba78c2390c8117eecfe038008d5"),
     (479070, "de44aec0988027274f19680334b02e25c2c1b9e04013b6cbad0602b3ccf0f81e")),
    ("2026-09-03", 142, 40, 30, 6, 113, True, False,
     (1826911, "c122b8ccee947c58859597a7549bb5dcb6691add3e405180ab915d43f6c43aa0"),
     (7113049, "e3e6a48ea767eaba17d4ab0e6d852e0b14a247a9ac1b418151e00a040bbe0aea"),
     (479123, "a3927a90d5a1825dfa92c6778aac4dd33362576d555f87744891f2c5884617fb")),
    ("2026-10-06", 160, 44, 29, 5, 86, True, False,
     (1824760, "77f2632c996c1545827eac6be06fc0f0f730876f8711afb4a1f001f9c1ea2826"),
     (7113830, "81b496ab7bee5b548e71df83fbf7de0ec2670d1e143f64733ec9c5a3932fdb01"),
     (479145, "02270018f2c70c6188a5192c912bba92efa0419c6d2894048cb2ea6366201f6b")),
    ("2026-11-04", 178, 47, 29, 5, 108, True, False,
     (1750808, "38c8892c745c38c9a32c680ae9e1c379d5e2593f9df98932714690db557745de"),
     (7113924, "c6d761c14dc6e7a4b557bc747d1d10cb456cdbb0b18bc537d0f0b157839fe711"),
     (479089, "ec347c5aef54c1d84d30b9ded0fd14360f98bbf9431259d785d262f9ea58fad9")),
]


def need(ok, message):
    if not ok:
        raise ValueError(message)


def norm(value):
    return " ".join(str(value).split())


def verified(data, pin, name):
    need((len(data), hashlib.sha256(data).hexdigest()) == pin, f"{name}: source fingerprint mismatch")
    return data


def month_pairs(month):
    return ("2026", month), ("2025", 12) if month == 1 else ("2026", month - 1)


def headers(month):
    *_, prior_r, ytd_r, pdf_pin, zip_pin, member_pin = PINS[month - 1]
    (y, m), (old_y, old_m) = month_pairs(month)
    marker = lambda enabled: " (R)" if enabled else ""
    words = (month_name[m], month_name[old_m], "Monthly", *["Year-to-Date"] * 3)
    years = (y, old_y + marker(prior_r), "Change", y, "2025" + marker(ytd_r), "Change")
    return words, years


def pdf_cells(pages, month):
    publication, census, bea, table_number, valuation_number, row_number, prior_r, ytd_r, *_ = PINS[month - 1]
    cover = norm(pages[0])
    pub = date.fromisoformat(publication)
    need(f"U.S. INTERNATIONAL TRADE IN GOODS AND SERVICES, {month_name[month].upper()} 2026" in cover
         and f", {month_name[pub.month].upper()} {pub.day}, {pub.year}" in cover
         and f"Release Number: CB 26-{census}, BEA 26-{bea}" in cover, "wrong PDF cover identity")
    notes = norm(pages[valuation_number - 1])
    need("Goods (Census Basis)" in notes and VALUATION in notes, "wrong PDF valuation or census basis")
    if month == 4:
        need(ANNUAL in norm(pages[4]), "annual revision notice absent")

    pages_found = [i for i, p in enumerate(pages, 1) if TITLE in norm(p) and any(
        norm(line).startswith(ITEM + " ") for line in p.splitlines())]
    need(pages_found == [table_number], "ambiguous or wrong PDF exhibit location")
    lines = [norm(line) for line in pages[table_number - 1].splitlines() if line.strip()]
    need(lines[:3] == ["- 10 -", PART, TITLE], "wrong PDF printed page, exhibit or seasonal status")
    page = " ".join(lines)
    need(ROUNDING in page and FOOTNOTE in lines and (NOTE in page) == (prior_r or ytd_r),
         "wrong PDF unit, basis or revision notes")
    words, years = map(" ".join, headers(month))
    need(lines.count(words) == lines.count(years) == 1
         and lines[lines.index(words) + 1:lines.index(words) + 3] == ["Item (1)", years],
         "wrong PDF period headers")
    group = [i for i, line in enumerate(lines) if line.startswith(GROUP + " ")]
    item = [i for i, line in enumerate(lines) if line.startswith(ITEM + " ")]
    need(len(group) == 1 and item == [group[0] + row_number - 81], "wrong or duplicate PDF row")
    values = lines[item[0]][len(ITEM):].split()
    need(len(values) == 6 and all(re.fullmatch(r"-?\d{1,3}(?:,\d{3})*", value) for value in values),
         "bad PDF value tokens")
    return tuple(map(lambda value: int(value.replace(",", "")), values))


def workbook_cells(workbook, month):
    *_, row_number, prior_r, ytd_r, pdf_pin, zip_pin, member_pin = PINS[month - 1]
    book = load_workbook(io.BytesIO(workbook), read_only=True, data_only=True, keep_links=False)
    try:
        need(book.sheetnames == ["8"], "wrong workbook sheet")
        rows = list(book["8"].iter_rows(max_row=155, max_col=7, values_only=True))
        cell = lambda row: rows[row - 1]
        need((cell(2)[0], cell(3)[0], cell(154)[0]) == (PART, TITLE, FOOTNOTE) and
             ROUNDING in norm(cell(4)[0]) and (NOTE in norm(cell(5)[0])) == (prior_r or ytd_r),
             "wrong workbook exhibit, unit, basis or revision notes")
        words, years = headers(month)
        need(tuple(map(norm, cell(6))) == ("Item (1)", *words)
             and tuple(map(norm, cell(7)[1:])) == years, "wrong workbook period headers")
        matching = [i for i, values in enumerate(rows, 1) if values[0] == ITEM]
        need(cell(81)[0] == GROUP and matching == [row_number], "wrong or duplicate workbook row")
        values = cell(row_number)[1:]
        need(len(values) == 6 and all(type(value) is int for value in values), "bad workbook value cells")
        return values
    finally:
        book.close()


def as_published(month, values):
    prior_r, ytd_r = PINS[month - 1][6:8]
    (y, m), (old_y, old_m) = month_pairs(month)
    year_month = f"{y}-{m:02}"
    marker = lambda enabled: " (R)" if enabled else ""
    previous = {"printedLabel": f"{month_name[old_m]} {old_y}{marker(prior_r)}",
                "period": f"{old_y}-{old_m:02}"}
    ytd = {"printedLabel": f"Year-to-Date 2025{marker(ytd_r)}", "through": f"2025-{m:02}"}
    if prior_r:
        previous["revisedMarkerPrinted"] = True
    if ytd_r:
        ytd["revisedMarkerPrinted"] = True
    period_info = [
        {"printedLabel": f"{month_name[m]} {y}", "period": year_month},
        previous,
        {"printedLabel": "Monthly Change"},
        {"printedLabel": "Year-to-Date 2026", "through": year_month},
        ytd,
        {"printedLabel": "Year-to-Date Change"},
    ]
    return [{**fields, "value": value} for fields, value in zip(period_info, values, strict=True)]


def issue(directory, month):
    publication, census, bea, table, valuation, row, _, _, pdf_pin, zip_pin, member_pin = PINS[month - 1]
    pdf_name, zip_name = f"ft900_26{month:02}.pdf", f"ft900xlsx_26{month:02}.zip"
    pdf = verified((directory / pdf_name).read_bytes(), pdf_pin, pdf_name)
    archive = verified((directory / zip_name).read_bytes(), zip_pin, zip_name)
    with zipfile.ZipFile(io.BytesIO(archive)) as bookzip:
        matches = [m for m in bookzip.infolist() if m.filename == MEMBER]
        need(len(matches) == 1 and matches[0].file_size == member_pin[0], "wrong workbook member")
        member = verified(bookzip.read(matches[0]), member_pin, MEMBER)
    pages = subprocess.run(["pdftotext", "-enc", "UTF-8", "-layout", "-", "-"],
                           input=pdf, stdout=subprocess.PIPE, check=True, timeout=30).stdout.decode().split("\f")
    values = pdf_cells(pages, month)
    need(values == workbook_cells(member, month), "PDF and workbook values differ")
    runtime = {
        "item": ITEM, "releaseDate": publication, "statisticalMonth": f"2026-{month:02}",
        "publishers": PUBLISHERS, "releaseIds": [f"CB 26-{census}", f"BEA 26-{bea}"],
        "unit": "millions of U.S. dollars", "seasonallyAdjusted": True,
        "accountingBasis": "Census basis (not balance of payments)",
        "valuationBasis": ("CBP-appraised merchandise value, excluding import duties, freight, insurance and other import charges"
                           if month == 8 else "CBP-appraised merchandise value, excluding duties, freight, insurance and other import charges"),
        "periods": as_published(month, values),
        "pdf": {"url": BASE + pdf_name, "sha256": pdf_pin[1], "exhibit": 8, "part": "A",
                "pdfPage": table, "printedPage": 10, "section": GROUP},
        "xlsx": {"url": BASE + zip_name, "sha256": zip_pin[1], "member": MEMBER,
                 "memberSha256": member_pin[1], "sheet": "8", "cells": f"A{row}:G{row}"},
    }
    provenance = {"month": runtime["statisticalMonth"], "releaseDate": publication, "releaseIds": runtime["releaseIds"],
                  "pdf": {**runtime["pdf"], "bytes": pdf_pin[0], "releasePage": 1, "valuationPage": valuation},
                  "xlsx": {**runtime["xlsx"], "bytes": zip_pin[0], "memberBytes": member_pin[0],
                           "headerCells": "A6:G7", "censusBasisCell": "A154"}}
    if month == 4:
        provenance["pdf"]["annualRevisionNoticePage"] = 5
    return runtime, provenance


def build(directory, controls_root):
    pairs = [issue(directory, month) for month in range(1, 10)]
    runtime = [projection for projection, _ in pairs]
    controls = [
        controls_root / "lanes/k-i-ft900-medical-equipment/runtime.json",
        controls_root / "src/ft900-sept-2026.runtime.json",
    ]
    need(runtime[-2:] == [json.loads(p.read_text(encoding="utf-8")) for p in controls],
         "existing August/September source controls changed")
    receipt = {"schema": "ft900-2026-historical-vintage-cohort-1", "index": INDEX,
               "grain": "One U.S. national, seasonally adjusted, Census-basis Medical equipment goods-import row per fixed FT900 issue",
               "scope": {"firstIssue": "2026-01", "lastIssue": "2026-09", "expectedIssues": 9,
                         "matchedIssues": len(runtime), "newIssues": 7, "existingControls": 2,
                         "sameIssueCellsReconciled": len(runtime) * 6,
                         "outsideCohort": "Not measured here; do not read as zero."},
               "issues": [provenance for _, provenance in pairs]}
    return runtime, receipt


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("originals", type=Path)
    arg.add_argument("--controls-root", type=Path, default=Path(__file__).resolve().parents[2])
    arg.add_argument("--runtime", action="store_true", help="emit only the allowlisted browser projection")
    arg.add_argument("--check", type=Path, help="compare exact generated bytes against an existing receipt or projection")
    args = arg.parse_args()
    try:
        runtime, receipt = build(args.originals, args.controls_root)
        output = json.dumps(runtime if args.runtime else receipt, ensure_ascii=False, indent=2) + "\n"
        if args.check:
            need(args.check.read_bytes() == output.encode(), "committed output differs from original replay")
        else:
            print(output, end="")
    except (KeyError, OSError, TypeError, ValueError, zipfile.BadZipFile, subprocess.SubprocessError) as e:
        arg.exit(1, f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
