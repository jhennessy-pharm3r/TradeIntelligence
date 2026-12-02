"""Scope and replay guards for the single FT900 source row."""
from pathlib import Path
import os
import unittest

from openpyxl import Workbook

from replay import (
    BASIS_NOTE, FOOTNOTE, GROUP, HEADER_1, HEADER_2, ITEM, PART, PDF, ROUNDING, TITLE, VALUES,
    pdf_values, receipt, verified, workbook_values,
)

COVER = ("FOR RELEASE AT 8:30 AM EDT, TUESDAY, OCTOBER 6, 2026\n"
         "U.S. INTERNATIONAL TRADE IN GOODS AND SERVICES, AUGUST 2026\n"
         "Release Number: CB 26-160, BEA 26-44")
NOTES = "Goods (Census Basis)\n" + BASIS_NOTE
TABLE = "\n".join(("- 10 -", PART, TITLE, ROUNDING, "(R) - Revised.",
                   HEADER_1, "Item (1)", HEADER_2, GROUP + " 2",
                   "neighbor 1", "neighbor 2", "neighbor 3", "neighbor 4",
                   ITEM + " 5,645 5,139 507 42,265 44,973 -2,709", FOOTNOTE))


def sheet():
    ws = Workbook().active
    ws.title = "8"
    fields = {
        "A2": PART, "A3": TITLE, "A4": ROUNDING, "A5": "(R) - Revised.", "A154": FOOTNOTE,
        "A81": GROUP, "A86": ITEM,
        "A6": "Item (1)", "B6": "August", "C6": "July", "D6": "Monthly ",
        "E6": "Year-to-Date", "F6": "Year-to-Date", "G6": "Year-to-Date",
        "B7": 2026, "C7": "2026 (R)", "D7": "Change", "E7": 2026, "F7": 2025, "G7": "Change",
    }
    for k, v in fields.items():
        ws[k] = v
    for col, v in zip("BCDEFG", VALUES, strict=True):
        ws[f"{col}86"] = v
    return ws


class ExactFt900Row(unittest.TestCase):
    def test_extract_source_columns_not_difference_of_display_cells(self):
        self.assertEqual(pdf_values(COVER, NOTES, TABLE), VALUES)
        self.assertEqual(workbook_values(sheet()), VALUES)
        self.assertNotEqual(VALUES[2], VALUES[0] - VALUES[1])
        self.assertNotEqual(VALUES[5], VALUES[3] - VALUES[4])

    def test_wrong_export_exhibit_duplicate_neighbor_and_recomputed_columns(self):
        for old, new in (
            (TITLE, TITLE.replace("Imports", "Exports")),
            (ITEM, "Medical supplies"),
            ("neighbor 1", ITEM + " 0 0 0 0 0 0"),
            (GROUP, "Another group"),
            (" 507 ", " 506 "),
            ("-2,709", "-2,708"),
        ):
            with self.subTest(old=old, new=new), self.assertRaises(ValueError):
                pdf_values(COVER, NOTES, TABLE.replace(old, new))

    def test_wrong_vintage_revision_units_or_basis(self):
        for cover, notes, table in (
            (COVER.replace("AUGUST", "SEPTEMBER"), NOTES, TABLE),
            (COVER, NOTES.replace("CBP-appraised", "CIF"), TABLE),
            (COVER, NOTES, TABLE.replace("2026 (R)", "2026")),
            (COVER, NOTES, TABLE.replace("millions", "thousands")),
            (COVER, NOTES, TABLE.replace(FOOTNOTE, "Balance of Payments detail")),
            (COVER, NOTES, TABLE.replace(PART, "Not seasonally adjusted")),
        ):
            with self.subTest(cover=cover[:40], notes=notes[:40], table=table[:40]), self.assertRaises(ValueError):
                pdf_values(cover, notes, table)

    def test_workbook_exact_row_headers_scope_and_literal_integer(self):
        for cell, value in (
            ("A85", ITEM), ("A86", "Medical supplies"), ("A81", "Another group"),
            ("C7", 2026), ("D86", 506), ("G86", -2708), ("B86", "5645"), ("A154", "Balance of payments"),
        ):
            ws = sheet()
            ws[cell] = value
            with self.subTest(cell=cell, value=value), self.assertRaises(ValueError):
                workbook_values(ws)

    def test_original_fingerprint_fails_closed(self):
        with self.assertRaisesRegex(ValueError, "exact source fingerprint mismatch"):
            verified(bytes(PDF[1]), PDF)

    @unittest.skipUnless(os.environ.get("FT900_ORIGINALS"), "set FT900_ORIGINALS to replay exact official source files")
    def test_official_originals_replay_to_committed_receipt(self):
        import json
        expected = Path(__file__).with_name("receipt.json").read_bytes()
        result = receipt(Path(os.environ["FT900_ORIGINALS"]))
        self.assertEqual((json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode(), expected)
        self.assertEqual(result["coverage"], {"admittedRows": 1, "matchingFormats": 2, "additionalRowsAdmitted": 0})
        self.assertEqual(set(result["row"]), {"item", "columns"})


if __name__ == "__main__":
    unittest.main()
