import json
from pathlib import Path
import os
import subprocess
import tempfile
import unittest

from replay import layout_facts, pdf_facts, replay

HERE = Path(__file__).resolve().parent
HTML = b'''<p>footer ignored</p><div role="main">
<p><strong>(Format Updated 3/08/2023)</strong></p>
<p>510(K) NUMBER</p><p>DATE RECEIVED</p><p>DECISION DATE</p><p>DECISION</p>
<p>510(k) DECISION CODES Substantially Equivalent Codes</p>
<p>SE Substantially Equivalent</p><p>Non-Substantially Equivalent Codes</p>
</div>'''
PDF_INFO = "Pages: 1\nCreationDate: D:20200504155632Z00'00'"
PDF_TEXT = """
 k_number string FDA-assigned premarket notification number
 decision_code string Four letter codes
 SESE = Substantially Equivalent
 SESR = Potential Recall
 decision_description string Description
 date_received string Date that the FDA Document Control Center received the submission.
 decision_date string This is the date on which FDA rendered a final decision on a 510(k) submission.
"""


class FieldsReference(unittest.TestCase):
    def test_html_vintage_and_layout_fail_closed(self):
        p = layout_facts(HTML)
        self.assertEqual(p["displayedFormatUpdatedOn"], "2023-03-08")
        self.assertEqual(p["selectedLiteralCode"], {"code": "SE", "labelAsPrinted": "Substantially Equivalent"})
        for changed in (
            HTML.replace(b"3/08/2023", b"3/08/2024"),
            HTML.replace(b"DATE RECEIVED", b"DECISION DATE"),
            HTML.replace(b"SE Substantially Equivalent", b"SE Potential Recall"),
            HTML.replace(b"SE Substantially Equivalent", b"SE Substantially Equivalent</p><p>SE Potential Recall"),
            HTML.replace(b'role="main"', b'role="region"'),
        ):
            with self.assertRaises(ValueError):
                layout_facts(changed)

    def test_no_recode_or_index_guess(self):
        p = pdf_facts(PDF_TEXT, PDF_INFO)
        self.assertFalse(p["bareSeDefinedInCapturedDecisionCodeRow"])
        self.assertIsNone(p["printedPublicationDate"])
        self.assertEqual([x["code"] for x in p["selectedLiteralCodes"]], ["SESE", "SESR"])
        for changed in (
            PDF_TEXT.replace("SESR = Potential Recall", "SE = Potential Recall"),
            PDF_TEXT.replace("SESR = Potential Recall", "SESE = Potential Recall"),
            PDF_TEXT.replace("SESE = Substantially Equivalent", "SE = Substantially Equivalent"),
            PDF_TEXT.replace("decision_date", "submitted_on"),
            PDF_TEXT.replace("received the submission", "made a decision"),
        ):
            with self.assertRaises(ValueError):
                pdf_facts(changed, PDF_INFO)

    def test_pdf_locators_and_metadata_fail_closed(self):
        for bad in ("Pages: 2\nCreationDate: D:20200504155632Z00'00'", "Pages: 1", ""):
            with self.assertRaises(ValueError):
                pdf_facts(PDF_TEXT, bad)

    def test_wrong_source_bytes_not_parsed(self):
        with tempfile.TemporaryDirectory() as td:
            p = Path(td)
            (p / "fda-layout.html").write_bytes(HTML)
            (p / "openfda-fields.pdf").write_text(PDF_TEXT)
            with self.assertRaisesRegex(ValueError, "Original bytes do not match fda-layout"):
                replay(p)

    @unittest.skipUnless(os.environ.get("FDA_510K_TERMS_ORIGINALS"), "Exact originals not supplied")
    def test_exact_both_originals_and_receipt(self):
        original_dir = os.environ["FDA_510K_TERMS_ORIGINALS"]
        expected = (HERE / "receipt.json").read_bytes()
        actual = subprocess.check_output(["python", "-B", str(HERE / "replay.py"), original_dir])
        self.assertEqual(actual, expected)
        receipt = json.loads(actual)
        self.assertEqual(len(receipt["sources"]), 2)
        self.assertEqual(len(receipt["archiveFormat"]["separateFieldsAsPrinted"]), 3)
        self.assertNotIn("currentStatus", receipt)
