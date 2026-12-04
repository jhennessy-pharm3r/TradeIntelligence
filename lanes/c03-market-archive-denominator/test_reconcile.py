from copy import deepcopy
import json
import os
from pathlib import Path
import unittest

from reconcile import inputs, members, reconcile

HERE = Path(__file__).resolve().parent
COVERAGE = os.getenv("C03_MARKET_COVERAGE")
BUILD = os.getenv("C03_MARKET_DATA")


class MemberContract(unittest.TestCase):
    def test_preserves_member_key_and_row_count(self):
        seeded = {"archiveMember":"fixture.csv", "compressedSha256":"a"*64, "uncompressedSha256":"b"*64,
                  "crc32":"C1C1C1C1", "sourceRows":17}
        self.assertEqual(members([seeded], True), {"fixture.csv":("a"*64, "b"*64, "c1c1c1c1", 17)})
        for edited in ([seeded, seeded], [{**seeded, "crc32":"xx"}], [{**seeded, "sourceRows":False}]):
            with self.assertRaisesRegex(ValueError, "Invalid or duplicate"):
                members(edited, True)


@unittest.skipUnless(COVERAGE and BUILD, "Use retained exact aggregate metadata and built Market assets")
class ExactReplay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sources = inputs(Path(COVERAGE), Path(BUILD))

    def test_frozen_receipt_and_nonadditive_counts(self):
        expected = json.loads((HERE / "receipt.json").read_text())
        result = reconcile(*self.sources)
        self.assertEqual(result, expected)
        self.assertEqual([m["matched_reported_members"] for m in result["archive_months"]], [5, 4, 4])
        self.assertFalse(result["independent_original_archives_replayed"])
        self.assertIsNone(result["historical_filer_role_occurrences"])

    def test_matching_reported_totals_do_not_override_member_hashes(self):
        h, c, i, s = deepcopy(self.sources)
        s["2026-08"]["weeklySources"][0]["uncompressedSha256"] = "e"*64
        with self.assertRaisesRegex(ValueError, "member sets differ"):
            reconcile(h, c, i, s)

    def test_member_order_is_not_identity(self):
        h, c, i, s = deepcopy(self.sources)
        s["2026-08"]["weeklySources"].reverse()
        self.assertEqual(reconcile(h,c,i,s), reconcile(*self.sources))

    def test_duplicate_group_rejected(self):
        h, c, i, s = deepcopy(self.sources)
        s["2026-08"]["rows"].append(s["2026-08"]["rows"][0])
        with self.assertRaisesRegex(ValueError, "duplicate aggregate"):
            reconcile(h, c, i, s)

    def test_equal_positive_counts_are_not_row_equivalence(self):
        h, c, i, s = deepcopy(self.sources)
        hist = next(r for r in h["rows"] if r[0] == "2026-08" and r[-1] == 1)
        market = next(r for r in s["2026-08"]["rows"] if r[-1] == 1)
        market[0], hist[3] = hist[1], "55SYNTHETIC"
        with self.assertRaisesRegex(ValueError, "cohort exclusion no longer reproduces"):
            reconcile(h, c, i, s)
