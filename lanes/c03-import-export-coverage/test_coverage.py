import json
import unittest
from pathlib import Path

from coverage import reconcile


def receipt(**changes):
    return {
        "role": "manufacturer", "fei": "2245451",
        "start": "2026-11-01", "end": "2026-11-30",
        "attemptedAtUtc": "2026-12-03T21:30:08Z", "state": "reviewed",
        "displayedCount": 4, "exportedCount": 4,
        "witnessSha256": "a" * 64, "exportSha256": "b" * 64, **changes,
    }


def record(result, role="manufacturer"):
    return next(x for x in result["coverage"] if x["role"] == role and x["fei"] == "2245451")


class CoverageTests(unittest.TestCase):
    def test_access_receipt_has_no_admitted_results(self):
        repo = Path(__file__).resolve().parents[2]
        path = repo / "docs/audits/stago-import-gap-access-2026-12-03.json"
        observed = json.loads(path.read_text(encoding="utf-8"))
        self.assertEqual({p["month"] for p in observed["archiveProbes"]}, {"2025-03", "2026-11"})
        for probe in observed["archiveProbes"]:
            self.assertIsNone(probe["archiveByteCount"])
            self.assertIsNone(probe["rangeCapability"])
            self.assertIsNone(probe["verifiedArchiveRows"])
            self.assertTrue(all(m["httpStatus"] == 403 for m in probe["methods"]))
        self.assertFalse(observed["dashboard"]["queryExecuted"])
        self.assertIsNone(observed["dashboard"]["exportedRows"])
        self.assertEqual(observed["publication"]["newArchiveReceipts"], 0)

    def test_unsearched_cut_has_80_pairs_not_zero(self):
        result = reconcile("2026-11", [])
        self.assertEqual(len(result["coverage"]), 80)
        self.assertEqual(len(result["summary"]), 4)
        self.assertIsNone(record(result)["observedQueryRows"])

    def test_valid_partitions_and_role_separation(self):
        result = reconcile("2026-11", [
            receipt(start="2026-11-16"),
            receipt(end="2026-11-15", displayedCount=0, exportedCount=None, exportSha256=None),
        ])
        row = record(result)
        self.assertEqual((row["verifiedDays"], row["observedQueryRows"]), (30, 4))
        self.assertEqual(row["state"], "covered-for-query")
        self.assertIsNone(record(result, "filer")["observedQueryRows"])

    def test_visible_zero_without_export(self):
        result = reconcile("2026-11", [receipt(displayedCount=0, exportedCount=None, exportSha256=None)])
        self.assertEqual(record(result)["observedQueryRows"], 0)
        self.assertEqual(record(result)["windows"][0]["disposition"], "verified-query-zero")

    def test_capped_or_inaccessible_cannot_claim_zero(self):
        for state in ("capped", "unavailable"):
            with self.subTest(state=state):
                row = record(reconcile("2026-11", [receipt(state=state, displayedCount=None, exportedCount=None, exportSha256=None)]))
                self.assertEqual((row["verifiedDays"], row["heldDays"], row["observedQueryRows"]), (0, 30, None))

    def test_partial_windows_keep_unsearched_days(self):
        row = record(reconcile("2026-11", [receipt(end="2026-11-20")]))
        self.assertEqual((row["verifiedDays"], row["unsearchedDays"]), (20, 10))

    def test_invalid_evidence_fails_closed(self):
        for invalid in (
            [receipt(displayedCount=10000, exportedCount=10000)],
            [receipt(displayedCount=0, exportedCount=0)],
            [receipt(exportedCount=3)],
            [receipt(end="2026-11-08"), receipt(start="2026-11-08")],
            [receipt(end="2026-12-01")],
            [receipt(witnessSha256="")],
            [receipt(exportSha256=None)],
            [receipt(role="importer")],
            [receipt(fei="123")],
            [receipt(state="capped", displayedCount=9999, exportedCount=None, exportSha256=None)],
            [receipt(ownerClaim="unverified")],
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                reconcile("2026-11", invalid)


if __name__ == "__main__":
    unittest.main()
