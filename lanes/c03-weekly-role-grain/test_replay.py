import copy
import json
import os
from pathlib import Path
import unittest

from replay import HERE, load_method, recheck_originals, replay, scope_bridge


class ReplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        scope = load_method("scope_method")
        cls.inputs = scope.load_inputs()
        cls.validated = scope.reconcile(**cls.inputs)

    def test_frozen_receipt_and_nonadditive_direction_counts(self):
        receipt = replay()
        self.assertEqual(receipt, json.loads((HERE / "receipt.json").read_text()))
        weekly = receipt["weekly_exact_ordered_pair_matrix"]
        self.assertEqual([weekly[key] for key in (
            "manufacturer_report_only_pair_file_keys", "importer_report_only_pair_file_keys",
            "both_reporting_directions_pair_file_keys", "distinct_ordered_pair_file_keys")],
            [56, 47, 100, 203])
        self.assertEqual(weekly["manufacturer_report_rows"] + weekly["importer_report_rows"], 303)
        self.assertIsNone(receipt["independent_shipments_observed"])

    def test_equal_counts_are_not_a_join_key(self):
        receipt = replay()
        cohort = receipt["historical_manufacturer_projection_partition_by_weekly_endpoint"]
        self.assertEqual(cohort["positive_weekly_importer_endpoint_only"], {
            "historical_manufacturer_feis": 1,
            "historical_positive_fei_months": 21,
            "historical_weighted_manufacturer_archive_occurrences": 57,
        })
        self.assertEqual(self.inputs["weekly"]["outsideMatrixHeldReporting"][0]["importerReportRows"], 57)
        self.assertEqual(sum(v["historical_weighted_manufacturer_archive_occurrences"] for v in cohort.values()), 13239)
        self.assertIsNone(receipt["historical_filer_occurrences"])

    def test_role_presence_requires_positive_ordered_pair_not_key_presence(self):
        bridge = replay()["historical_manufacturer_projection_partition_by_weekly_endpoint"]
        keys = tuple(bridge)
        self.assertEqual([bridge[k]["historical_manufacturer_feis"] for k in keys], [4, 1, 0, 2, 3])
        self.assertEqual([bridge[k]["historical_positive_fei_months"] for k in keys], [299, 21, 0, 92, 182])
        self.assertEqual([bridge[k]["historical_weighted_manufacturer_archive_occurrences"] for k in keys],
                         [10755, 57, 0, 234, 2193])

    def test_unordered_endpoint_coalescing_cannot_pass_matrix_scope(self):
        altered = copy.deepcopy(self.inputs)
        pair = next(x for x in altered["weekly"]["pairMatrix"] if x["distinctPairFileIds"])
        pair["manufacturerFei"], pair["importerFei"] = pair["importerFei"], pair["manufacturerFei"]
        with self.assertRaisesRegex(ValueError, "exact ordered pair matrix"):
            scope_bridge(altered, self.validated)

    def test_adding_directions_cannot_replace_exact_union(self):
        altered = copy.deepcopy(self.inputs)
        pair = next(x for x in altered["weekly"]["pairMatrix"] if x["bothDirectionsAtPairFileGrain"])
        pair["distinctPairFileIds"] = pair["manufacturerReportRows"] + pair["importerReportRows"]
        with self.assertRaisesRegex(ValueError, "pair-file grain"):
            scope_bridge(altered, self.validated)

    def test_unknown_cannot_become_a_searched_negative_or_a_positive(self):
        altered = copy.deepcopy(self.inputs)
        unknown = altered["weekly"]["heldHistoricalFeisNotSearchedAsExactRoleKeys"][0]["historicalFei"]
        pair = next(x for x in altered["weekly"]["pairMatrix"] if not x["distinctPairFileIds"])
        pair["manufacturerFei"] = unknown
        with self.assertRaisesRegex(ValueError, "exact ordered pair matrix"):
            scope_bridge(altered, self.validated)

    @unittest.skipUnless(os.getenv("C03_WEEKLY_ORIGINALS"), "Set C03_WEEKLY_ORIGINALS to exact existing local originals")
    def test_allowed_originals_reproduce_and_scoped_bare_file_counts_only(self):
        proof = recheck_originals(Path(os.environ["C03_WEEKLY_ORIGINALS"]), replay())
        self.assertEqual(proof, {"exact_positive_pairs": 4, "exact_ordered_pair_file_keys": 203,
                                "distinct_bare_file_ids_in_positive_pairs_only": 203})
        # These scoped sets happen to be disjoint. The prior held control is not:
        # never downgrade the key to a bare FILE ID on that basis.
        held = self.inputs["weekly"]["outsideMatrixHeldReporting"][0]
        self.assertEqual(held["bareFileIdsAlsoInReviewedExactPairs"], 52)
        self.assertIsNone(held["unresolvedCounterpartyFei"])


if __name__ == "__main__":
    unittest.main()
