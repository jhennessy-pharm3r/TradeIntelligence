from collections import Counter
import json
import unittest

from replay import ACCESSORIES, HERE, classify, summarize_index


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

    def test_exact_source_scoping_and_no_inference(self):
        valid = ["  Disposables  ", "  00801   Plastic chimneys", "  10802   Glass object"]
        self.assertEqual("plastic", classify("00801", valid, "test"))
        self.assertIsNone(classify("00802", valid, "test"))
        with self.assertRaisesRegex(ValueError, "missing exact Disposables section"):
            classify("00801", valid[1:], "test")
        with self.assertRaisesRegex(ValueError, "ambiguous REF"):
            classify("00801", valid + valid[1:2], "test")
        self.assertIsNone(classify("00801", ["Disposables", "00801  No class specified"], "test"))

    def test_material_receipt_is_typed_staged_and_leaf_only(self):
        batch = json.loads((HERE / "material-observations.json").read_text())
        self.assertEqual(2, len(batch["documents"]))
        self.assertEqual(10, len(batch["records"]))
        self.assertEqual(5, batch["uniqueExactRefs"])
        self.assertEqual(28, batch["verifiedPageOccurrences"])
        self.assertEqual(Counter(plastic=8, glass=2), Counter(r["material"] for r in batch["records"]))
        self.assertEqual("pending-independent-rights-and-evidence-review", batch["runtimeAdmission"])
        self.assertEqual(len(batch["records"]), len({r["id"] for r in batch["records"]}))
        source_ids = {d["id"] for d in batch["documents"]}
        for record in batch["records"]:
            self.assertIn(record["sourceDocumentId"], source_ids)
            self.assertIn(record["ref"], ACCESSORIES)
            self.assertIsNone(record["market"])
            self.assertEqual({"id", "sourceDocumentId", "ref", "grain", "role", "material",
                              "pdfPages", "section", "market"}, record.keys())
        for d in batch["documents"]:
            self.assertEqual("all-rights-reserved-no-source-reproduction", d["reuseStatus"])
            self.assertEqual("original-bytes-verified", d["accessStatus"])
            self.assertIsNone(d["market"])


if __name__ == "__main__":
    unittest.main()
