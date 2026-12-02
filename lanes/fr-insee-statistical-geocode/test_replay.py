from copy import deepcopy
from hashlib import sha256
import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import HERE, TARGETS, normalize, replay, require_exact_keys, validate_ranges, verified


class ExactFrenchCohort(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads((HERE / "receipt.json").read_text())
        self.ranges = json.loads((HERE / "ranges.json").read_text())

    def test_bounds_and_digest_hold_scope(self):
        entries = self.ranges["ranges"]
        validate_ranges(entries)
        overlap = deepcopy(entries)
        overlap[1] = deepcopy(overlap[0])
        with self.assertRaisesRegex(ValueError, "overlapping"):
            validate_ranges(overlap)
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "range.bin"
            file.write_bytes(b"ABCD")
            self.assertEqual(verified(file, 4, sha256(b"ABCD").hexdigest()), b"ABCD")
            for content in (b"QWER", b"ABC", b"ABCDE"):
                file.write_bytes(content)
                with self.assertRaisesRegex(ValueError, "range changed"):
                    verified(file, 4, sha256(b"ABCD").hexdigest())

    def test_exact_keys_no_duplicate_or_reused_physical_rows(self):
        keys = [(key, i) for i, key in enumerate(sorted(TARGETS))]
        require_exact_keys(keys)
        for counterexample in [keys + [keys[0]], keys[:-1] + [("30515140900129", 11)],
                               keys[:-1] + [(keys[-1][0], 0)]]:
            with self.assertRaisesRegex(ValueError, "duplicate exact SIRET"):
                require_exact_keys(counterexample)

    def test_close_keys_do_not_share_official_rows(self):
        observations = {r["siret"]: r for r in self.receipt["observations"]}
        for control in self.receipt["distinctKeyControls"]:
            a, b = [observations[k] for k in control["exactKeys"]]
            self.assertEqual(a["communeCode"], b["communeCode"])
            self.assertNotEqual(a["locator"], b["locator"])
        self.assertEqual(self.receipt["coverage"]["mapPrepared"], 0)
        self.assertEqual(self.receipt["municipalReference"]["exactCivicRows"], 1)

    def test_scope_quality_and_crs_fail_closed_and_coordinates_not_emitted(self):
        # Synthetic parser controls, not exact publisher points.
        row = (10, "30515140900136", 650000.0, 6869000.0, "11", "2154",
               "92004", None, 48.91, 2.31)
        self.assertEqual(set(normalize(row, 3, 9)),
                         {"siret", "communeCode", "qualityCode", "epsg",
                          "randomPlacementDistanceFieldSupplied", "locator"})
        for i, replacement in enumerate((None, "30515140900135", 6869000.0, 650000.0, "12",
                                         "4326", "95607", 20.0, 2.31, 48.91)):
            if i:
                with self.assertRaisesRegex(ValueError, "Out-of-scope"):
                    normalize(row[:i] + (replacement,) + row[i+1:], 3, 9)

    def test_partial_and_dictionary_mismatch_boundary(self):
        self.assertFalse(self.receipt["source"]["fullFileReplayed"])
        self.assertFalse(self.receipt["dictionary"]["catalogueDigestMatched"])
        self.assertNotEqual(self.receipt["dictionary"]["publisherReportedChecksumSha1"],
                            self.receipt["dictionary"]["capturedChecksumSha1"])
        self.assertFalse(self.receipt["disclosure"]["preciseCoordinatesPublished"])
        for row in self.receipt["observations"]:
            self.assertEqual(set(row["locator"]), {"rowGroup0", "rowWithinGroup0", "fileRow0"})

    @unittest.skipUnless(os.environ.get("SIRENE_CAPTURE_PATH"), "retain off-repo exact byte ranges")
    def test_replay_all_retained_original_ranges(self):
        self.assertEqual(replay(Path(os.environ["SIRENE_CAPTURE_PATH"]), self.ranges, self.receipt),
                         self.receipt["observations"])
