from copy import deepcopy
import json
from pathlib import Path
import unittest

from reconcile import load, reconcile

HERE = Path(__file__).resolve().parent


class ReplayTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.frozen = load()

    def mutate(self, edit, pattern):
        altered = deepcopy(self.frozen)
        edit(altered)
        with self.assertRaisesRegex(ValueError, pattern):
            reconcile(altered)

    def test_checked_counts_match_receipt(self):
        result = reconcile(self.frozen)
        self.assertEqual(result, json.loads((HERE/"receipt.json").read_text()))
        self.assertEqual(result["scoped_nonempty_screened_lookups"],354)
        groups=[(r["bounded_report_country"],r["reconciled_report_empty_months"]) for r in result["scoped_reports"]]
        self.assertEqual(groups,[("FR",0),("IE",4),("DE",0),("FR",0),("IE",2),("DE",0)])

    def test_duplicate_report_cannot_fill_same_size_month_denominator(self):
        self.mutate(lambda d:d["de_early"]["report_bins"].__setitem__(1, d["de_early"]["report_bins"][0]),
                    "Missing or repeated")

    def test_unreconciled_report_cannot_be_counted_as_empty(self):
        def edit(d):
            row=next(r for p in d["fr_ie"]["periods"] for r in p["countries"] if r["state"]=="report_no_results")
            row["state"]="unavailable"
        self.mutate(edit,"unreconciled report state")

    def test_nonempty_zero_target_cannot_be_claimed_as_report_empty(self):
        self.mutate(lambda d:d["fr_ie"]["periods"][0]["countries"][0].__setitem__("state","report_no_results"),
                    "empty report must not contain rows")

    def test_report_rows_cannot_fill_missing_national_denominator(self):
        def edit(d):
            next(a for a in d["national"]["import_refusals"]["archives"] if a["status"]=="blocked")["counts"]={"accepted":4014}
        self.mutate(edit,"Blocked national group is not measured")

    def test_rolling_archive_does_not_inherit_end_of_month(self):
        def edit(d):
            next(a for a in d["national"]["import_refusals"]["archives"] if a["period"]=="2024-present")["source_date_max"]="2026-10-31"
        self.mutate(edit,"National original and displayed reader differ")
