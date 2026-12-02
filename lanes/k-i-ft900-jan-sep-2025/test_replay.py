"""Controls for the bounded January–September 2025 national source receipt."""

from datetime import date
import json
import os
from pathlib import Path
import unittest

import replay


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())
        self.issues = self.receipt["issues"]

    def test_nine_vintages_with_exact_signed_cells_and_distinct_date_grain(self):
        self.assertEqual([x["issuePeriod"] for x in self.issues], [f"2025-{m:02}" for m in range(1, 10)])
        self.assertEqual([x["issued"] for x in self.issues], [
            "2025-03-06", "2025-04-03", "2025-05-06", "2025-06-05", "2025-07-03",
            "2025-08-05", "2025-09-04", "2025-11-19", "2025-12-11",
        ])
        self.assertTrue(all(date.fromisoformat(x["issued"]) > date.fromisoformat(x["issuePeriod"] + "-01")
                            and x["periodGrain"] == "year-to-date" for x in self.issues))
        self.assertEqual([tuple(c["value"] for c in i["columns"]) for i in self.issues], [
            (5431, 5505, -74, 5431, 5037, 394), (5893, 5431, 462, 11324, 10172, 1152),
            (5666, 5892, -226, 16989, 15162, 1827), (5680, 5722, -42, 22694, 20105, 2588),
            (5700, 5667, 33, 28381, 25281, 3100), (5722, 5699, 23, 34101, 30449, 3653),
            (5876, 5719, 157, 39975, 35725, 4250), (5460, 5875, -415, 45433, 41035, 4398),
            (5186, 5462, -275, 50621, 46459, 4163),
        ])
        sep = self.issues[8]["columns"]
        self.assertNotEqual(sep[0]["value"] - sep[1]["value"], sep[2]["value"])

    def test_marker_controls_absolute_prior_period_and_unmarked_march_revision(self):
        jan, _, mar, apr, *_ = (x["columns"] for x in self.issues)
        self.assertEqual(jan[1], {"label": "December 2024 (R)", "period": "2024-12", "value": 5505})
        self.assertEqual(jan[4], {"label": "Year-to-Date 2024 (R)", "period": "2024-01", "value": 5037})
        self.assertEqual(mar[0]["value"], 5666)
        self.assertEqual(apr[1], {"label": "March 2025", "period": "2025-03", "value": 5722})
        self.assertEqual(self.issues[3]["annualRevisionNoticePdfPage"], 5)
        self.assertEqual(sum(x["columns"][1]["label"].endswith("(R)") for x in self.issues), 8)
        self.assertEqual(sum(x["columns"][4]["label"].endswith("(R)") for x in self.issues), 1)

    def test_fixed_formats_scope_and_no_other_rows(self):
        self.assertEqual(self.receipt["counts"], {"fixedIssues": 9, "originalFiles": 18, "matchedPublishedCells": 54})
        self.assertEqual(set(self.receipt), {"schema", "scope", "counts", "issues"})
        self.assertEqual(self.receipt["scope"]["item"], "Medical equipment")
        self.assertEqual(self.receipt["scope"]["basis"], "Census basis, seasonally adjusted")
        self.assertEqual(self.receipt["scope"]["units"], "millions of U.S. dollars")
        for i, (issue, edition) in enumerate(zip(self.issues, replay.EDITIONS, strict=True), 1):
            keys = {"issuePeriod", "issued", "releaseIds", "publisherIssueUrl", "periodGrain", "columns", "sources"}
            if i == 4:
                keys.add("annualRevisionNoticePdfPage")
            self.assertEqual(set(issue), keys)
            self.assertEqual([x["format"] for x in issue["sources"]], ["PDF", "XLSX"])
            for src, ext in zip(issue["sources"], ("pdf", "xlsx"), strict=True):
                self.assertEqual(set(src), {"format", "url", "bytes", "sha256", "locator"})
                self.assertEqual((src["bytes"], src["sha256"]), edition.file(ext)[1:])
                self.assertEqual(src["url"], edition.url(ext))
        self.assertEqual(len({s["sha256"] for i in self.issues for s in i["sources"]}), 18)
        self.assertTrue(self.issues[5]["sources"][0]["url"].endswith("/trad0625_0.pdf"))

    def test_fails_closed_on_source_change_cell_conflict_or_wrong_display_scope(self):
        with self.assertRaisesRegex(ValueError, "source size or SHA-256 differs"):
            replay.verified(b"not an original", replay.EDITIONS[0].pdf)
        with self.assertRaisesRegex(ValueError, "PDF and XLSX disagree"):
            replay.matched((5186, 5462, -275, 50621, 46459, 4163), (5186, 5462, -276, 50621, 46459, 4163))
        e = replay.EDITIONS[3]
        rows = [(None,) * 7 for _ in range(156)]
        def place(i, *cells):
            rows[i - 1] = cells + (None,) * (7 - len(cells))
        for i, title in ((2, replay.PART), (3, replay.TITLE), (4, replay.UNITS), (5, replay.NOTES),
                         (81, replay.GROUP), (154, replay.BASIS)):
            place(i, title)
        words, years = replay.headers(e)
        place(6, "Item (1)", *words)
        place(7, None, *years)
        place(e.sheet_row, replay.ITEM, 5680, 5722, -42, 22694, 20105, 2588)
        self.assertEqual(replay.workbook_rows(rows, e)[1], 5722)
        place(7, None, "2025", "2025 (R)", *years[2:])
        with self.assertRaisesRegex(ValueError, "wrong XLSX period headings"):
            replay.workbook_rows(rows, e)
        place(7, None, *years)
        place(155, replay.ITEM)
        with self.assertRaisesRegex(ValueError, "duplicate XLSX row"):
            replay.workbook_rows(rows, e)

    @unittest.skipUnless(os.environ.get("FT900_JAN_SEP_2025_ORIGINALS"), "requires 18 official originals")
    def test_original_exact_replay(self):
        directory = Path(os.environ["FT900_JAN_SEP_2025_ORIGINALS"])
        self.assertEqual(replay.replay(directory), self.receipt)


if __name__ == "__main__":
    unittest.main()
