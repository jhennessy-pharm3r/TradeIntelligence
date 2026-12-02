"""Replay one official September 2026 FT900 national aggregate from two exact originals."""
import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

from openpyxl import load_workbook

LANES = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("ft900_reference", LANES / "k-i-ft900-medical-equipment" / "replay.py")
august = importlib.util.module_from_spec(spec)
spec.loader.exec_module(august)
require, norm, verified = august.require, august.norm, august.verified

PDF = ("ft900_2609.pdf", 1750808, "38c8892c745c38c9a32c680ae9e1c379d5e2593f9df98932714690db557745de")
ZIP = ("ft900xlsx_2609.zip", 7113924, "c6d761c14dc6e7a4b557bc747d1d10cb456cdbb0b18bc537d0f0b157839fe711")
MEMBER = ("exh8.xlsx", 479089, "ec347c5aef54c1d84d30b9ded0fd14360f98bbf9431259d785d262f9ea58fad9")
H1 = "September August Monthly Year-to-Date Year-to-Date Year-to-Date"
H2 = "2026 2026 (R) Change 2026 2025 Change"
COVER = "U.S. INTERNATIONAL TRADE IN GOODS AND SERVICES, SEPTEMBER 2026"
PUBLISHED = "FOR RELEASE AT 8:30 AM EST, WEDNESDAY, NOVEMBER 4, 2026"
IDS = "Release Number: CB 26-178, BEA 26-47"
VALUES = (5543, 5643, -99, 47805, 50293, -2488)
PRIOR_RECEIPT = LANES / "k-i-ft900-medical-equipment" / "receipt.json"
PRIOR_SHA = "630a3f76ed66c9ae412bec3425fe77e2cd7fe5e19ae122b59f17fa29d418c398"


def exact_values(values):
    require(all(type(v) is int for v in values) and values == VALUES, "published September-vintage cells differ")
    return values


def pdf_values(cover, notes, table):
    require(all(k in norm(cover) for k in [COVER, PUBLISHED, IDS]), "PDF release vintage mismatch")
    require("Goods (Census Basis)" in norm(notes) and august.BASIS_NOTE in norm(notes), "PDF valuation scope mismatch")
    lines = [norm(x) for x in table.splitlines() if x.strip()]
    require(lines[:3] == ["- 10 -", august.PART, august.TITLE], "PDF Exhibit 8A location mismatch")
    require(all(x in norm(table) for x in [august.ROUNDING, "(R) - Revised.", august.FOOTNOTE]),
            "PDF unit, revision or accounting basis mismatch")
    require(lines.count(H1) == lines.count(H2) == 1 and lines[lines.index(H1) + 1:lines.index(H1) + 3] == ["Item (1)", H2],
            "PDF period headers mismatch")
    item = [i for i, ln in enumerate(lines) if ln == august.ITEM or ln.startswith(august.ITEM + " ")]
    groups = [i for i, ln in enumerate(lines) if ln.startswith(august.GROUP + " ")]
    require(len(groups) == 1 and item == [groups[0] + 27], "PDF row not unique at September-vintage offset")
    row = lines[item[0]][len(august.ITEM):].split()
    require(len(row) == 6 and all(re.fullmatch(r"-?\d{1,3}(?:,\d{3})*", v) for v in row), "PDF value tokens mismatch")
    return exact_values(tuple(int(v.replace(",", "")) for v in row))


def workbook_values(sheet):
    def values(index, first=0):
        return tuple(sheet[f"{c}{index}"].value for c in "ABCDEFG"[first:])
    require(sheet.title == "8" and sheet["A2"].value == august.PART and sheet["A3"].value == august.TITLE,
            "workbook sheet/exhibit mismatch")
    require(august.ROUNDING in sheet["A4"].value and "(R) - Revised." in sheet["A5"].value
            and sheet["A154"].value == august.FOOTNOTE, "workbook unit, revision or accounting basis mismatch")
    require(tuple(norm(v) for v in values(6)) ==
            ("Item (1)", "September", "August", "Monthly", "Year-to-Date", "Year-to-Date", "Year-to-Date")
            and values(7, 1) == (2026, "2026 (R)", "Change", 2026, 2025, "Change"),
            "workbook period headers mismatch")
    match = [i for i, (v,) in enumerate(sheet.iter_rows(min_col=1, max_col=1, values_only=True), 1) if v == august.ITEM]
    require(sheet["A81"].value == august.GROUP and match == [108], "workbook row not unique at September-vintage locator")
    return exact_values(values(108, 1))


def earlier_august():
    raw = PRIOR_RECEIPT.read_bytes()
    require(hashlib.sha256(raw).hexdigest() == PRIOR_SHA, "reviewed August baseline changed")
    older = json.loads(raw)
    observation = older["row"]["columns"][0]
    require(older["release"]["statisticalMonth"] == "2026-08" and observation["period"] == "2026-08"
            and observation["value"] == 5645, "earlier reported August field not in expected scope")
    return {"receiptSha256": PRIOR_SHA, "originalIssueMonth": "2026-08",
            "printedAugustInAugustIssue": observation["value"],
            "relationship": "separate August issue; not overwritten by this later vintage"}


def build(folder):
    pdf = verified((folder / PDF[0]).read_bytes(), PDF)
    xlsx_zip = verified((folder / ZIP[0]).read_bytes(), ZIP)

    def page(p):
        return subprocess.run(["pdftotext", "-f", str(p), "-l", str(p), "-enc", "UTF-8", "-layout", "-", "-"],
                              input=pdf, stdout=subprocess.PIPE, check=True, timeout=30).stdout.decode("utf-8")

    a = pdf_values(page(1), page(5), page(29))
    with zipfile.ZipFile(io.BytesIO(xlsx_zip)) as z:
        require(z.namelist().count(MEMBER[0]) == 1, "workbook member not unique")
        xlsx = verified(z.read(MEMBER[0]), MEMBER)
    book = load_workbook(io.BytesIO(xlsx), read_only=True, data_only=True, keep_links=False)
    try:
        require(book.sheetnames == ["8"], "workbook sheet set mismatch")
        b = workbook_values(book["8"])
    finally:
        book.close()
    require(a == b, "two official formats disagree")
    return {
        "schema": "ft900-september-2026-national-medical-equipment-v1",
        "retrievedOnUtc": "2026-12-02",
        "publishers": august.PUBLISHERS,
        "issue": {"statisticalMonth":"2026-09","publishedDate":"2026-11-04","censusId":"CB 26-178","beaId":"BEA 26-47"},
        "coverage": {"aggregateRows":1,"matchingFormatsPerSet":2,"matchingCaptureSets":2,"publishedToApp":0},
        "sources": {
            "pdf": {**august.provenance(PDF), "physicalPage":29, "printedPage":10, "exhibit":"8","part":"A",
                    "issueLocatorPage":1,"valuationLocatorPage":5,"group":august.GROUP},
            "xlsxZip": {**august.provenance(ZIP),"member":MEMBER[0],"memberBytes":MEMBER[1],"memberSha256":MEMBER[2],
                        "sheet":"8","cells":"A108:G108","headerCells":"A6:G7","censusBasisCell":"A154",
                        "relationToPdf":"same issue, alternate official format"},
        },
        "measurement": {"grain":"one nationwide U.S. goods-import end-use item in one issue",
                        "item":august.ITEM,"unit":"millions of U.S. dollars","seasonallyAdjusted":True,
                        "accounting":"Census basis (not balance of payments)",
                        "valuation":"CBP-appraised merchandise value, excluding duties, freight, insurance and other import charges"},
        "columns": [
            {"printedLabel":"September 2026","period":"2026-09","value":a[0]},
            {"printedLabel":"August 2026 (R)","period":"2026-08","revisedMarkerPrinted":True,"value":a[1]},
            {"printedLabel":"Monthly Change","value":a[2]},
            {"printedLabel":"Year-to-Date 2026","through":"2026-09","value":a[3]},
            {"printedLabel":"Year-to-Date 2025","through":"2025-09","value":a[4]},
            {"printedLabel":"Year-to-Date Change","value":a[5]},
        ],
        "earlierAugustComparisonContext": earlier_august(),
        "limits": [
            "Fixed historical edition, not a current estimate. Do not collapse period and edition.",
            "Change cells are as printed, not recomputed from separately rounded displayed values.",
            "Two matching formats and repeated captures do not add observations or independent estimates.",
            "No company, product, FEI, SKU, trade lane, origin, destination, shipment, HTS, tariff or duty inference.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("originals", type=Path)
    args = p.parse_args()
    try:
        print(json.dumps(build(args.originals), ensure_ascii=False, indent=2))
    except (KeyError,OSError,TypeError,ValueError,zipfile.BadZipFile,subprocess.SubprocessError) as e:
        p.exit(1, f"Replay refused: {e}\n")


if __name__ == "__main__":
    main()
