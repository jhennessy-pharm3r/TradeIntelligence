from copy import deepcopy
import os
from pathlib import Path
import unittest

from replay import ARCHIVE_STATE, MONTHS, UNKNOWN, decode, encode, load_inputs, reconcile

RECEIPT = Path(__file__).with_name("receipt.json")


class ReceiptTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.receipt = decode(RECEIPT.read_bytes())
        checkout = os.environ.get("IMPORTDEMO_PINNED_CHECKOUT")
        cls.originals = load_inputs(Path(checkout)) if checkout else None

    def test_matrix_separates_receipt_unknown_and_independent_absence(self):
        month_rows = self.receipt["months"]
        self.assertEqual([r["month"] for r in month_rows], list(MONTHS))
        self.assertEqual([r["month"] for r in month_rows if r["archive"] is None], list(UNKNOWN))
        self.assertTrue(all(r["counts"] is None and r["upstreamReceiptState"] == "unknown"
                            for r in month_rows if r["archive"] is None))
        self.assertTrue(all(r["counts"] is not None and r["upstreamReceiptState"] == ARCHIVE_STATE
                            for r in month_rows if r["archive"] is not None))
        self.assertTrue(all(r["independentOriginalState"] == "not_replayed" and r["independentObservedRows"] is None
                            for r in month_rows))
        self.assertEqual(len({r["archive"]["sha256ReportedByUpstream"] for r in month_rows if r["archive"]}), 128)
        self.assertEqual(sum(r["archive"]["memberReceipts"] for r in month_rows if r["archive"]), 556)

    def test_observed_totals_are_archive_scoped_and_no_join_keys_projected(self):
        summary = self.receipt["summary"]
        self.assertEqual((summary["upstreamArchiveScopedScannedRows"],
                          summary["upstreamArchiveScopedManufacturerFeiSelectedLines"],
                          summary["upstreamArchiveScopedManufacturerNameReviewLines"]), (618060224, 13239, 2257))
        self.assertEqual(summary["distinctUpstreamUncompressedDigests"], 555)
        self.assertEqual(self.receipt["overlap"]["months"], ["2024-10", "2024-11"])
        self.assertEqual(self.receipt["overlap"]["upstreamManufacturerFeiLinesPerOccurrence"], 35)
        self.assertEqual((summary["upstreamDistinctCandidateFeiKeys"], summary["olderUpstreamRegistrySubsetChecked"],
                          summary["olderUpstreamRegistrySubsetNotChecked"]), (30, 22, 8))
        self.assertEqual((summary["independentFDAOriginalMonthsReplayed"],
                          summary["independentFDALineAdmissions"]), (0, 0))
        forbidden_keys = {"fei", "line", "entry", "shipment_count", "raw_record_file", "fda_product_code",
                          "reported_names", "source_evidence_ids", "reported_fda_origin_countries"}

        def keys(value):
            if isinstance(value, dict):
                return set(value) | set().union(*(keys(v) for v in value.values()))
            if isinstance(value, list):
                return set().union(*(keys(v) for v in value))
            return set()
        self.assertFalse(keys(self.receipt) & forbidden_keys)

    def originals_or_skip(self):
        if self.originals is None:
            self.skipTest("Set IMPORTDEMO_PINNED_CHECKOUT for exact upstream replay")
        return deepcopy(self.originals)

    def test_source_replay_byte_exact(self):
        args = self.originals_or_skip()
        self.assertEqual(encode(reconcile(**args)).encode(), RECEIPT.read_bytes())

    def test_rejects_shifted_members_and_forged_missing_months(self):
        args = self.originals_or_skip()
        args["coverage"]["archive_audits"][0]["manifest"]["archive_sha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "archive digest"):
            reconcile(**args)
        args = self.originals_or_skip()
        args["coverage"]["missing_or_failed_months"] = []
        with self.assertRaisesRegex(ValueError, "membership"):
            reconcile(**args)
        args = self.originals_or_skip()
        shadow = next(a for a in args["coverage"]["archive_audits"] if a["month"] == "2024-11")["manifest"]
        overlap = next(member for member in shadow["source_members"]
                       if member["sourceMemberCompressedSha256"] == self.receipt["overlap"]["compressedSha256"])
        overlap["sourceMemberCompressedSha256"] = "0" * 64
        with self.assertRaisesRegex(ValueError, "payload duplication"):
            reconcile(**args)

    def test_rejects_merging_candidate_and_selected_fei_grains(self):
        args = self.originals_or_skip()
        args["candidates"]["records"][0]["fei"] = args["summary"]["by_manufacturer_fei"][0]["fei"]
        with self.assertRaisesRegex(ValueError, "beyond reported scope"):
            reconcile(**args)


if __name__ == "__main__":
    unittest.main()
