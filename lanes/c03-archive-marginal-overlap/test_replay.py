import copy
from collections import Counter
from itertools import product
import json
import os
from pathlib import Path
import unittest

from replay import FILE_PINS, ROOT, input_bytes, match_marginal, overlap_bounds, reconcile


def group(a, b="UZ", c="CODE", d="open"):
    return (a, b, c, d)


class AggregateTests(unittest.TestCase):
    def test_marginal_uses_occurrence_weights_not_group_counts(self):
        fixture = {"2030-01": {group("A"): 4, group("A", c="OTHER"): 3, group("B"): 2}}
        source = [{"month": "2030-01", "fei": "A", "line_rows": 7},
                  {"month": "2030-01", "fei": "B", "line_rows": 2}]
        self.assertEqual(match_marginal(fixture, source, "fei", 0),
                         {"exactBins": 2, "occurrencesInThisProjection": 9})
        # Alter exact bins without altering either global count. Total parity alone fails.
        source[0]["line_rows"] = 6
        source[1]["line_rows"] = 3
        with self.assertRaisesRegex(ValueError, "marginal differs"):
            match_marginal(fixture, source, "fei", 0)

    def test_duplicate_and_invalid_marginal_bins_rejected(self):
        fixture = {"2030-01": {group("A"): 1}}
        item = {"month": "2030-01", "fei": "A", "line_rows": 1}
        with self.assertRaisesRegex(ValueError, "Duplicate upstream marginal bin"):
            match_marginal(fixture, [item, item], "fei", 0)
        with self.assertRaisesRegex(ValueError, "Invalid upstream marginal bin"):
            match_marginal(fixture, [{**item, "line_rows": True}], "fei", 0)

    def test_exact_joint_keys_not_loose_marginal_overlap(self):
        first = Counter({group("A", "UZ"): 4, group("B", "ZZ"): 5})
        second = Counter({group("A", "ZZ"): 4, group("B", "UZ"): 5})
        with self.assertRaisesRegex(ValueError, "common-group capacity"):
            overlap_bounds(first, second, 1)

    def test_bounds_agree_with_every_feasible_small_allocation(self):
        minima = [2, 4, 3]
        keys = [group("A"), group("A", c="OTHER"), group("B")]
        first = Counter(dict(zip(keys, [2, 8, 3])))
        second = Counter(dict(zip(keys, [7, 4, 3])))
        want = 7
        possibilities = [allocation for allocation in product(*(range(n + 1) for n in minima))
                         if sum(allocation) == want]
        expected = [
            {"value": "A", "lower": min(a + b for a, b, _ in possibilities),
             "upper": max(a + b for a, b, _ in possibilities)},
            {"value": "B", "lower": min(c for _, _, c in possibilities),
             "upper": max(c for _, _, c in possibilities)},
        ]
        result = overlap_bounds(first, second, want)
        self.assertEqual(result["manufacturerFeiBounds"], expected)
        self.assertEqual(result["commonGroupCapacity"], 9)
        self.assertEqual(result["commonGroupBins"], 3)

    def test_byte_pin_requires_exact_content_not_only_length(self):
        _, size, _ = FILE_PINS["runtime"]
        with self.assertRaisesRegex(ValueError, "Unreviewed bytes"):
            input_bytes("runtime", b" " * size)


@unittest.skipUnless(os.getenv("C03_AGGREGATE_SUMMARY"), "Set C03_AGGREGATE_SUMMARY to pinned public summary")
class PinnedTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = {k: input_bytes(k, (Path(os.environ["C03_AGGREGATE_SUMMARY"]) if k == "upstream"
                                         else ROOT / p).read_bytes()) for k, (p, _, _) in FILE_PINS.items()}

    def test_exact_reviewed_fixture(self):
        saved = json.loads(Path(__file__).with_name("receipt.json").read_text())
        observed = reconcile(**self.inputs)
        self.assertEqual(observed, saved)
        self.assertEqual([x["exactBins"] for x in observed["marginals"].values()], [594, 380, 3061])
        self.assertEqual(observed["archiveScopedManufacturerOccurrences"], 13239)
        self.assertEqual(observed["repeatedMemberConditionalBounds"]["commonGroupCapacity"], 83)
        self.assertEqual(observed["coverage"]["publisherMonthsWithoutReviewedWholeArchive"],
                         ["2021-07", "2025-03", "2026-11"])
        self.assertIsNone(observed["coverage"]["filerArchiveObservedCount"])
        gap = observed["historicalFeisAbsentFromBoundedWeeklyListingProjection"]
        self.assertEqual((gap["sumHistoricalOccurrences"], gap["distinctArchiveMonthsWithAnyOfTheseFeis"]),
                         (2193, 127))

    def test_unknown_covered_month_promotion_rejected(self):
        altered = copy.deepcopy(self.inputs["member"])
        lookup = {m["month"]: m for m in altered["months"]}
        lookup["2021-07"]["counts"] = {"manufacturerFeiSelectedLines": 0}
        with self.assertRaisesRegex(ValueError, "Unknown member month was promoted"):
            reconcile(**(self.inputs | {"member": altered}))

    def test_duplicate_full_runtime_group_rejected(self):
        altered = copy.deepcopy(self.inputs["runtime"])
        altered["rows"].append(altered["rows"][0])
        with self.assertRaisesRegex(ValueError, "Duplicate full group key"):
            reconcile(**(self.inputs | {"runtime": altered}))


if __name__ == "__main__":
    unittest.main()
