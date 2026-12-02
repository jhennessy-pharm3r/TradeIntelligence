import json
import unittest
from replay import HERE, EXPECTED, public_projection, verify_headers, verify_register


class AuditTest(unittest.TestCase):
    def test_optional_review_attachments_are_exact_registry_rows(self):
        ref = "K082248"
        link = f'<tr><th>FDA Review</th><td><a href="https://www.accessdata.fda.gov/cdrh_docs/reviews/{ref}.pdf">Decision Summary</a></td></tr>'
        self.assertTrue(verify_register(link.encode(), ref, True).endswith(ref+".pdf"))
        with self.assertRaisesRegex(ValueError, "linked FDA record changed"):
            verify_register(link.encode(), "K130090", True)
        with self.assertRaisesRegex(ValueError, "attachment availability changed"):
            verify_register(link.replace("FDA Review","Applicant Record").encode(), ref, True)
        self.assertIsNone(verify_register(b"<table></table>", "K212183", False))

    def test_reference_proof_differs_from_document_type(self):
        ref = "K082248"
        lines = ["510(k) SUBSTANTIAL EQUIVALENCE DETERMINATION", "DECISION SUMMARY",
                 "INSTRUMENT ONLY", "", "Number", ref, "Appendix label"]
        self.assertEqual("printed-510k-and-register-link", verify_headers(lines, ref, "decision-summary"))
        with self.assertRaisesRegex(ValueError, "decision summary header changed"):
            verify_headers(lines, "K253658", "decision-summary")
        memo = ["SPECIAL 510(k): Device Modification",
                "ODE Review Memorandum (Decision Making Document is Attached)", "Unrelated entry K212183"]
        self.assertEqual("exact-register-link", verify_headers(memo,"K093167","ode-review-memorandum"))
        with self.assertRaisesRegex(ValueError, "administrative memo heading changed"):
            verify_headers(memo,"K151867","oir-decision-memorandum")

    def test_display_projection_is_bounded_and_sums_to_cohort(self):
        receipt = json.loads((HERE / "receipt.json").read_text())
        projection = json.loads((HERE / "runtime.json").read_text())
        self.assertEqual(public_projection(receipt), projection)
        self.assertEqual(8, receipt["candidateRegisters"])
        self.assertEqual(7, receipt["verifiedOriginalPdfs"])
        self.assertEqual("K212183", receipt["missingReviewAttachment"]["reference"])
        self.assertEqual(set(EXPECTED), {row["reference"] for row in projection["documents"]})
        payload = json.dumps(projection)
        for forbidden in ["reviewUrl", "registerSha256", "K212183", "Decision Making Document is Attached", "https://", "%PDF-"]:
            self.assertNotIn(forbidden, payload)


if __name__ == "__main__":
    unittest.main()
