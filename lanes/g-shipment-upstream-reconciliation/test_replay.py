import copy
import json
import os
from pathlib import Path
import subprocess
import unittest

from replay import COMMIT, MONTHS, PINS, decode_unique, encode, integer, reconcile, replay, unique_rows

ARTIFACT = Path(__file__).with_name("receipt.json")
UPSTREAM = os.environ.get("IMPORTDEMO_PINNED_CHECKOUT")


class ArtifactTest(unittest.TestCase):
    def test_exact_universe_admission_status_and_allowlist(self):
        r = json.loads(ARTIFACT.read_bytes())
        months, totals = r["months"], r["counts"]
        self.assertEqual([m["month"] for m in months], MONTHS)
        self.assertEqual([m["month"] for m in months if m["upstreamReceipt"] == "members_only"], ["2026-10"])
        self.assertEqual(sum(m["upstreamReceipt"] == "unknown" for m in months), 63)
        self.assertEqual(sum(m["upstreamMembers"] or 0 for m in months), 291)
        self.assertEqual(sum(m["upstreamScannedRows"] or 0 for m in months), 248068055)
        self.assertEqual(totals["independentOriginalMonthsReplayed"], 0)
        self.assertEqual(totals["independentLineAdmissions"], 0)
        for m in months:
            self.assertEqual(set(m), {"month", "upstreamReceipt", "upstreamMembers", "upstreamScannedRows",
                                      "independentOriginal", "independentObservedRows"})
            self.assertEqual(m["independentOriginal"], "not_replayed")
            self.assertIsNone(m["independentObservedRows"])
            if m["upstreamReceipt"] == "unknown":
                self.assertIsNone(m["upstreamMembers"])
                self.assertIsNone(m["upstreamScannedRows"])

    def test_hard_fail_on_duplicate_month_outside_universe_or_json_field(self):
        for rows in ([{"m":"2016-01"}, {"m":"2016-01"}], [{"m":"2026-11"}]):
            with self.assertRaises(ValueError):
                unique_rows(rows, "m")
        with self.assertRaises(ValueError):
            decode_unique(b'{"audit": 1, "audit": 2}')
        self.assertFalse(integer(True))
        self.assertFalse(integer(-1))


@unittest.skipUnless(UPSTREAM, "Provide IMPORTDEMO_PINNED_CHECKOUT for retained-original replay")
class PinnedReplayTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = {name: decode_unique(subprocess.check_output(["git", "-C", UPSTREAM, "show", f"{COMMIT}:{path}"]))
                      for name, (path, _, _) in PINS.items()}

    def test_actual_exact_git_objects_and_generated_bytes(self):
        receipt = replay(UPSTREAM)
        self.assertEqual(ARTIFACT.read_bytes(), encode(receipt).encode())
        totals = receipt["counts"]
        self.assertEqual((totals["upstreamFeiSelectedLineRows"], totals["upstreamNameReviewLineRows"]), (7679, 1164))
        self.assertEqual(totals["distinctBareMemberNames"], 59)
        self.assertEqual(totals["distinctUpstreamCompressedMemberDigests"], 291)
        self.assertEqual(totals["distinctUpstreamUncompressedMemberDigests"], 291)

    def test_malformed_month_member_count_digests_dimension_control_do_not_promote(self):
        def mismatch_summary(d):
            d["audit"]["archive_audits"][0]["name_review_line_rows"] += 1
        def mismatch_member(d):
            d["coverage"]["archive_audits"][0]["manifest"]["source_members"][0]["rows_scanned"] += 1
        def duplicate_digest(d):
            rows = d["coverage"]["archive_audits"]
            key = "sourceMemberUncompressedSha256"
            rows[1]["manifest"]["source_members"][0][key] = rows[0]["manifest"]["source_members"][0][key]
        def dimension_double_count(d):
            d["audit"]["by_reported_origin"].append(d["audit"]["by_reported_origin"][0])
        def boundary_count_shift(d):
            d["last"]["counts"]["source_rows_scanned"] += 1
        def partial_whole_hash_alias(d):
            d["audit"]["archive_audits"][-1]["archive_sha256"] = "a" * 64
        for change in (mismatch_summary, mismatch_member, duplicate_digest, dimension_double_count,
                       boundary_count_shift, partial_whole_hash_alias):
            d = copy.deepcopy(self.inputs)
            change(d)
            with self.subTest(change=change.__name__), self.assertRaises(ValueError):
                reconcile(**d)
