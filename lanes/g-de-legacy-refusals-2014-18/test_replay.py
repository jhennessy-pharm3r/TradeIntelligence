from datetime import date
from email.message import Message
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

from replay import (
    AccessDenied, CONTROL_MONTH, MISSING, MONTHS, PARSER_PATH, build, control_rows,
    legacy, public_fetch, require_control, totals,
)


class Coverage(unittest.TestCase):
    def test_nonoverlapping_valid_months(self):
        self.assertEqual((MONTHS[0], MONTHS[-1], len(set(MONTHS))), ("2014-01", "2018-12", 60))
        self.assertFalse(set(MONTHS) & set(legacy.MONTHS))
        self.assertNotIn(CONTROL_MONTH, MONTHS)
        for period in MONTHS:
            self.assertEqual(date.fromisoformat(period + "-01").isoformat()[:7], period)

    def test_unknown_does_not_turn_into_zero(self):
        unknown = dict(rows_checked=None, exact_matches=None, same_fei_different_name=None)
        empty = dict(rows_checked=0, exact_matches=[], same_fei_different_name=0)
        checked = dict(rows_checked=17, exact_matches=[], same_fei_different_name=2)
        self.assertIsNone(totals([unknown])["exact_matches_in_screened_rows"])
        self.assertEqual(totals([unknown, empty]), dict(attempted=2, reconciled=1, unknown=1,
            screened_report_rows=0, exact_matches_in_screened_rows=0,
            same_fei_different_name_in_screened_rows=0))
        self.assertEqual(totals([unknown, checked])["unknown"], 1)
        self.assertEqual(totals([unknown, checked])["screened_report_rows"], 17)

    def test_original_drift_or_key_identity_mismatch_fails(self):
        with self.assertRaisesRegex(ValueError, "differs from pinned original"):
            control_rows(b"not the archived control")
        original = {("key", i): ("000001", "Name") for i in range(44)}
        self.assertEqual(require_control(original, original)["matched_exact_key_fei_name"], 44)
        changed = {**original, ("key", 43): ("000002", "Name")}
        with self.assertRaisesRegex(ValueError, "boundary control failed"):
            require_control(changed, original)

    def test_exact_404_only_and_denial_abort_before_report(self):
        calls = []
        def error_at_archive(url):
            calls.append(url)
            if url == legacy.INTRO:
                return {"http_status": 200}, b"Import_Refusal_2014-2018.zip"
            if url == legacy.PUBLIC_SCRIPT:
                return {"http_status": 200}, b"facades.getCountryProductList facades.selection location.href='downloads/'"
            if url == MISSING:
                return {"http_status": 403, "content_type": "text/html"}, b"denied"
            raise AssertionError("read past archive failure")
        with self.assertRaisesRegex(ValueError, "HTTP 404"):
            build("2026-12-02", b"", fetch=error_at_archive)
        self.assertEqual(calls, [legacy.INTRO, legacy.PUBLIC_SCRIPT, MISSING])
        def blocked(request, timeout):
            raise HTTPError(request.full_url, 429, "test", Message(), BytesIO())
        with patch("replay.sleep", return_value=None), self.assertRaises(AccessDenied):
            public_fetch(MISSING, opener=blocked)
        with self.assertRaisesRegex(ValueError, "Unexpected report destination"):
            public_fetch("https://example.invalid/")

    def test_receipt_inventory_keeps_only_scoped_metadata(self):
        receipt = json.loads(Path(__file__).with_name("receipt.json").read_bytes())
        bins = receipt["report_bins"]
        self.assertEqual([r["period"] for r in bins], list(MONTHS))
        self.assertEqual(receipt["scope"]["target_exact_fei"], "3003943960")
        self.assertEqual(receipt["scope"]["target_exact_reported_name"], "TCOAG DEUTSCHLAND GMBH")
        self.assertEqual(receipt["parser_sha256"], sha256(PARSER_PATH.read_bytes()).hexdigest())
        self.assertEqual(receipt["counts"], totals(bins))
        self.assertEqual(receipt["years"], {
            str(y): totals([r for r in bins if r["period"].startswith(f"{y}-")])
            for y in range(2014, 2019)})
        self.assertEqual(receipt["positive_control"]["matched_exact_key_fei_name"], 44)
        self.assertEqual(receipt["source_checks"]["advertised_archive"]["http_status"], 404)
        for row in bins:
            self.assertTrue(set(row) <= {"period", "summary", "selection", "state",
                "summary_germany_rows", "reason", "rows_checked", "exact_matches",
                "same_fei_different_name"})
            for original in ("summary", "selection"):
                if original in row:
                    self.assertTrue(set(row[original]) <= {"http_status", "method",
                        "content_type", "bytes", "sha256", "read_state"})
            if row["rows_checked"] is None:
                self.assertIsNone(row["exact_matches"])
            else:
                self.assertTrue(all(set(m) == {"refusal_date", "source_line_key_sha256"}
                                    for m in row["exact_matches"]))


if __name__ == "__main__":
    unittest.main()
