import json
import os
from pathlib import Path
import unittest

from openpyxl import Workbook

from replay import (COVER, H1, H2, IDS, PDF, PUBLISHED, VALUES, august, build,
                    earlier_august, pdf_values, verified, workbook_values)


def fixture():
    cover = "\n".join([COVER, PUBLISHED, IDS])
    notes = "Goods (Census Basis) " + august.BASIS_NOTE
    table = "\n".join(["- 10 -", august.PART, august.TITLE, august.ROUNDING, "(R) - Revised.",
                       august.FOOTNOTE, H1, "Item (1)", H2, august.GROUP + " 1",
                       *["Not selected " + str(i) for i in range(26)],
                       "Medical equipment 5,543 5,643 -99 47,805 50,293 -2,488"])
    return cover, notes, table


def sheet_fixture():
    book = Workbook()
    s = book.active
    s.title = "8"
    for cell, value in (("A2", august.PART), ("A3", august.TITLE), ("A4", august.ROUNDING),
                        ("A5", "(R) - Revised."), ("A81", august.GROUP), ("A154", august.FOOTNOTE)):
        s[cell] = value
    for index, values in ((6, ("Item (1)", "September", "August", "Monthly", "Year-to-Date", "Year-to-Date", "Year-to-Date")),
                          (7, (None, 2026, "2026 (R)", "Change", 2026, 2025, "Change")),
                          (108, (august.ITEM, *VALUES))):
        for col, value in zip("ABCDEFG", values):
            s[f"{col}{index}"] = value
    return s


class SeptemberAggregate(unittest.TestCase):
    def test_printed_cells_keep_original_revision_and_change(self):
        self.assertEqual(pdf_values(*fixture()), VALUES)
        self.assertEqual(workbook_values(sheet_fixture()), VALUES)
        self.assertEqual(earlier_august()["printedAugustInAugustIssue"],5645)
        self.assertEqual(VALUES[1],5643)
        self.assertNotEqual(VALUES[0]-VALUES[1],VALUES[2])

    def test_wrong_release_basis_exhibit_and_month_marker_are_not_accepted(self):
        c,n,t=fixture()
        for name,args in [
            ("August issue",(c.replace("SEPTEMBER","AUGUST"),n,t)),
            ("BOP basis",(c,n.replace("Census Basis","Balance of Payments"),t)),
            ("exports",(c,n,t.replace(august.TITLE,"Exhibit 7. U.S. Exports of Goods"))),
            ("missing revision",(c,n,t.replace("(R) Change","Change"))),
            ("not seasonally adjusted",(c,n,t.replace(august.PART,"Part B: Not Seasonally Adjusted"))),
            ("unit",(c,n,t.replace("millions","billions"))),
        ]:
            with self.subTest(case=name), self.assertRaises(ValueError):
                pdf_values(*args)

    def test_wrong_vintage_row_duplicate_and_displayed_cell_subtraction_reject(self):
        for label, change in [
            ("old workbook offset",lambda s: (s.__setitem__("A86",august.ITEM),s.__setitem__("A108","wrong"))),
            ("duplicate",lambda s:s.__setitem__("A109",august.ITEM)),
            ("rounded subtraction",lambda s:s.__setitem__("D108",-100)),
            ("old August reading",lambda s:s.__setitem__("C108",5645)),
            ("wrong units",lambda s:s.__setitem__("A4",august.ROUNDING.replace("millions","billions"))),
        ]:
            with self.subTest(case=label), self.assertRaises(ValueError):
                sheet=sheet_fixture()
                change(sheet)
                workbook_values(sheet)

    def test_unreviewed_original_even_if_same_size_fails(self):
        with self.assertRaisesRegex(ValueError, "original|fingerprint"):
            verified(b" " * PDF[1], PDF)

    @unittest.skipUnless(os.getenv("FT900_SEPT_ORIGINALS"), "exact original files not supplied")
    def test_exact_originals_replay_receipt_byte_for_byte(self):
        value=build(Path(os.environ["FT900_SEPT_ORIGINALS"]))
        written=(json.dumps(value,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(written,Path(__file__).with_name("receipt.json").read_bytes())
