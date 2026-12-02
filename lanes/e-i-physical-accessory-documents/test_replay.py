import json
import unittest

from replay import DOCUMENTS, HERE, summarize_index, verify_document_fingerprints


class ProjectionTests(unittest.TestCase):
    def test_sds_projection_reconciles_sources_and_overlap(self):
        d = json.loads((HERE.parents[1] / "src/sds-index-pointer-breakdown.json").read_text())
        self.assertEqual(73, d["sameStringInBoth"] + d["stagoOnlyStrings"] + d["biocytexOnlyStrings"])
        self.assertEqual(118, d["pointerRows"])
        self.assertEqual(118, sum(sum(p["pointerRows"] for p in i["pages"]) for i in d["indexes"]))
        self.assertEqual(8, sum(i["suffixUsRows"] for i in d["indexes"]))
        self.assertEqual(5, d["suffixUsDistinctStrings"])
        self.assertEqual(0, d["individualOriginalsInInventory"])
        self.assertEqual(0, d["directIndividualUrls"])
        self.assertTrue(all(i["marketStatus"] == "not-established" for i in d["indexes"]))
        self.assertNotIn("catalogue_reference", json.dumps(d))

    def test_reject_empty_or_changed_index_source(self):
        with self.assertRaisesRegex(ValueError, "unexpected SDS index sources"):
            summarize_index([], [])

    def test_catalogue_receipt_has_only_bibliography_and_counts(self):
        batch = json.loads((HERE / "catalogue-bibliography.json").read_text())
        self.assertEqual({"observedOn", "documents", "privateReviewCounts", "displayStatus"}, batch.keys())
        self.assertEqual(2, len(batch["documents"]))
        self.assertEqual("bibliographic-metadata-only", batch["displayStatus"])
        self.assertEqual({"selectedEditionRefPairs": 10, "reviewedEditionRefPairs": 10,
                          "uniqueExactRefs": 5, "pageOccurrences": 28}, batch["privateReviewCounts"])
        allowed = {"id", "title", "publisher", "editionMonth", "hostScope", "url", "rightsNoticeUrl",
                   "sha256", "bytes", "language", "pageCount", "editionLocator", "accessStatus",
                   "reuseStatus", "market"}
        for doc, expected in zip(batch["documents"], DOCUMENTS):
            self.assertEqual(allowed, doc.keys())
            self.assertEqual(expected["sha256"], doc["sha256"])
            self.assertEqual(expected["url"], doc["url"])
            self.assertEqual("all-rights-reserved-no-source-reproduction", doc["reuseStatus"])
            self.assertIsNone(doc["market"])

    def test_fingerprint_mismatch_fails_closed(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        with TemporaryDirectory() as tmp:
            path = Path(tmp)
            (path / DOCUMENTS[0]["file"]).write_bytes(b"%PDF-example")
            with self.assertRaisesRegex(ValueError, "original fingerprint not verified"):
                verify_document_fingerprints(path)


if __name__ == "__main__":
    unittest.main()
