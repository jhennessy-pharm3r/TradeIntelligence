"""Fail-closed tests for the narrow historical national reference receipt."""

import json
import os
from pathlib import Path
import unittest

import replay


class ReceiptTests(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads(Path(__file__).with_name("receipt.json").read_text())

    def test_cohort_preserves_exact_distinct_vintages_and_annual_grain(self):
        issues = self.receipt["issues"]
        self.assertEqual([i["issuePeriod"] for i in issues], ["2025-10", "2025-11", "2025-12"])
        self.assertEqual([i["issued"] for i in issues], ["2026-01-08", "2026-01-29", "2026-02-19"])
        self.assertEqual([i["periodGrain"] for i in issues], ["year-to-date", "year-to-date", "annual"])
        self.assertEqual([tuple(c["value"] for c in i["columns"]) for i in issues], [
            (5102, 5191, -90, 55728, 51772, 3956),
            (5194, 5095, 99, 60916, 57115, 3800),
            (5122, 5189, -67, 65978, 62584, 3394),
        ])
        self.assertNotEqual(5102 - 5191, issues[0]["columns"][2]["value"])
        self.assertNotEqual(60916 - 57115, issues[1]["columns"][5]["value"])
        self.assertEqual(issues[1]["columns"][1], {"label": "October 2025 (R)", "period": "2025-10", "value": 5095})
        self.assertEqual(issues[2]["columns"][1], {"label": "November 2025 (R)", "period": "2025-11", "value": 5189})
        self.assertEqual(issues[2]["columns"][3], {"label": "Annual 2025", "period": "2025", "value": 65978})
        self.assertEqual(issues[2]["columns"][5], {"label": "Annual Change", "period": None, "value": 3394})

    def test_fixed_source_and_projection_scope(self):
        self.assertEqual(self.receipt["counts"], {"fixedIssues": 3, "originalFiles": 6, "matchedPublishedCells": 18})
        self.assertEqual(self.receipt["scope"]["item"], "Medical equipment")
        self.assertEqual(self.receipt["scope"]["market"], "United States national imports")
        self.assertEqual(set(self.receipt), {"schema", "scope", "counts", "issues"})
        for issue, edition in zip(self.receipt["issues"], replay.EDITIONS, strict=True):
            self.assertEqual(set(issue), {"issuePeriod", "issued", "publisherIssueUrl", "periodGrain", "columns", "sources"})
            self.assertEqual([s["format"] for s in issue["sources"]], ["PDF", "XLSX"])
            for s, ext in zip(issue["sources"], ("pdf", "xlsx"), strict=True):
                self.assertEqual(set(s), {"format", "url", "bytes", "sha256", "locator"})
                self.assertEqual((s["bytes"], s["sha256"]), getattr(edition, ext))
                self.assertEqual(s["url"], edition.url(ext))
        all_sources = [s["sha256"] for i in self.receipt["issues"] for s in i["sources"]]
        self.assertEqual(len(set(all_sources)), 6)

    def test_rejects_changed_original_and_conflicting_cells(self):
        with self.assertRaisesRegex(ValueError, "source size or SHA-256 differs"):
            replay.verified(b"wrong bytes", replay.EDITIONS[0].pdf)
        with self.assertRaisesRegex(ValueError, "PDF and XLSX disagree"):
            replay.matched((5102, 5191, -90, 55728, 51772, 3956), (5102, 5191, -89, 55728, 51772, 3956))

    def test_fails_closed_on_wrong_workbook_grain_and_duplicate_target(self):
        e = replay.EDITIONS[-1]
        rows = [(None,) * 7 for _ in range(156)]
        place = lambda n, *vals: rows.__setitem__(n - 1, vals + (None,) * (7 - len(vals)))
        place(2, replay.PART)
        place(3, replay.TITLE)
        place(4, replay.UNITS)
        place(5, replay.NOTES)
        words, years = replay.headers(e)
        place(6, "Item (1)", *words)
        place(7, None, *years)
        place(81, replay.GROUP)
        place(87, replay.ITEM, 5122, 5189, -67, 65978, 62584, 3394)
        place(154, replay.BASIS)
        self.assertEqual(replay.workbook_rows(rows, e)[2], -67)
        place(6, "Item (1)", *words[:3], "Year-to-Date", "Year-to-Date", "Year-to-Date")
        with self.assertRaisesRegex(ValueError, "wrong XLSX period headings"):
            replay.workbook_rows(rows, e)
        place(6, "Item (1)", *words)
        place(155, replay.ITEM)
        with self.assertRaisesRegex(ValueError, "duplicate XLSX row"):
            replay.workbook_rows(rows, e)

    @unittest.skipUnless(os.environ.get("FT900_Q4_2025_ORIGINALS"), "requires the 6 official original files")
    def test_original_byte_exact_replay(self):
        actual = replay.replay(Path(os.environ["FT900_Q4_2025_ORIGINALS"]))
        self.assertEqual(actual, self.receipt)


if __name__ == "__main__":
    unittest.main()
