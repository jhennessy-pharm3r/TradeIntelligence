"""Offline checks of the listing occurrence, tuple identity and hold rules."""
import json
from pathlib import Path
import tempfile
import unittest

import replay


def old(row_id, name="Model", occurrences=1):
    return dict(id=row_id, fei="1", label=name, code="ABC", application="K123456", occurrences=occurrences)


def locator(lid, offset):
    return (str(lid), "900", lid + 10, str(offset), offset + 20, 31)


class ListingParityTests(unittest.TestCase):
    def test_same_name_rows_on_two_listing_ids_remain_two_observations(self):
        key = ("1", "Model", "ABC", "K123456")
        raw = [locator(1, 2), locator(1, 3), locator(2, 2), locator(2, 3)]
        result = replay.compare([old("registration-index-test", occurrences=2)], {key: raw})
        self.assertEqual(result["exactTupleMatches"], 1)
        excess = result["excessRawOccurrenceRows"][0]
        self.assertEqual((excess["originalRawOccurrences"], excess["distinctListingOccurrences"]), (4, 2))

    def test_literal_suffix_in_name_is_never_an_exact_identity_join(self):
        original = ("1", "Model 123.0", "ABC", "K123456")
        comparison = replay.compare([old("proof", "Model 123")], {original: [locator(2, 1)]})
        self.assertEqual(comparison["exactTupleMatches"], 0)
        self.assertEqual(comparison["upstreamOnlyKeysHeld"], 1)
        self.assertEqual(comparison["originalOnlyKeysHeld"], 1)
        self.assertEqual(comparison["dispositionRows"][0]["disposition"], "held-label-not-exact")
        self.assertNotIn("Model", json.dumps(comparison))

    def test_other_nonexact_names_fail_closed(self):
        with self.assertRaisesRegex(ValueError, "nonexact string"):
            replay.compare([old("unmatched")], {("1", "Another Model", "ABC", "K123456"): [locator(2, 1)]})

    def test_extra_original_keys_fail_closed(self):
        keys = [("1", "Model", "ABC", "K123456"), ("1", "New", "ABC", "K123456")]
        with self.assertRaisesRegex(ValueError, "Not every original"):
            replay.compare([old("one")], {key: [locator(i, 2)] for i, key in enumerate(keys, 1)})

    def test_dedup_never_discards_distinct_listing_ids(self):
        key = ("1", "Model", "ABC", "K123456")
        with self.assertRaisesRegex(ValueError, "source listing occurrence mismatch"):
            replay.compare([old("stale")], {key: [locator(1, 1), locator(2, 1)]})

    def test_same_grain_existing_duplicate_key_fails(self):
        with self.assertRaisesRegex(ValueError, "Duplicate existing"):
            replay.compare([old("one"), old("two")], {})

    def test_proprietary_file_key_normalization_is_narrow(self):
        self.assertEqual(replay.file_id("2000.0", proprietary=True), "2000")
        self.assertEqual(replay.file_id("2000", proprietary=True), "2000")
        self.assertIsNone(replay.file_id("2000.0"))
        for x in ["0200.0", "2000.00", "2e3", " 2000", "2000.1"]:
            self.assertIsNone(replay.file_id(x, proprietary=True))

    def test_changed_original_rejected_before_parse(self):
        with tempfile.TemporaryDirectory() as dirname:
            (Path(dirname) / "Registration.zip").write_bytes(b"corrupt")
            with self.assertRaisesRegex(ValueError, "input SHA-256"):
                replay.parse(Path(dirname), "Registration", lambda *_: None)

    def test_committed_receipt_does_not_admit_more_runtime_rows(self):
        result = json.loads((replay.HERE / "receipt.json").read_text())
        rows = result["dispositionRows"]
        self.assertEqual(len(rows), 386)
        self.assertEqual(len({r["targetId"] for r in rows}), len(rows))
        self.assertEqual(sum(r["originalRawOccurrences"] for r in rows), 465)
        self.assertEqual(sum(r["originalDistinctListingOccurrences"] for r in rows), 457)
        self.assertEqual([r["targetId"] for r in rows if r["disposition"] == "held-label-not-exact"],
                         ["registration-index-0301", "registration-index-0369"])
        self.assertEqual({r["targetId"] for r in result["excessRawOccurrenceRows"]},
                         {"registration-index-0036", "registration-index-0039",
                          "registration-index-0055", "registration-index-0119"})
        self.assertEqual(result["exactTupleMatches"], 384)
        self.assertFalse(any(k in rows[0] for k in ("label", "fei", "code", "application", "material")))


if __name__ == "__main__":
    unittest.main()
