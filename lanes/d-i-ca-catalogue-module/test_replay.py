"""Small negative and actual exact original tests."""
import copy
import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import ADMITTED_SHA, checked_json, replay, verify_comparison, verify_pdf, verify_row

HERE = Path(__file__).resolve().parent
SYNTHETIC = "To order\n    87508 Long Track Module\n    87509 \aInstrument Transfer Module\n"


class SelectedCatalogueRow(unittest.TestCase):
    def test_exact_name_ref_and_header(self):
        verify_row(SYNTHETIC)
        for s in (
            SYNTHETIC.replace("87509", "875090"),
            SYNTHETIC.replace("87509", "87508"),
            SYNTHETIC.replace("Instrument Transfer Module", "Long Track Module"),
            SYNTHETIC.replace("Instrument Transfer Module", "\nInstrument Transfer Module"),
            SYNTHETIC.replace("To order", "Summary"),
            SYNTHETIC + " 87509 Instrument Transfer Module\n",
            SYNTHETIC + " 87509 Other\n",
            SYNTHETIC.replace("To order", "To order\nTo order"),
            SYNTHETIC.replace("To order", "To order" + "\n\n" * 8),
        ):
            with self.assertRaises(ValueError):
                verify_row(s)

    def test_wrong_pdf_fails_before_parsing(self):
        with tempfile.TemporaryDirectory() as td:
            f = Path(td) / "candidate.pdf"
            f.write_bytes(b"%PDF-1.7\nfake")
            with self.assertRaisesRegex(ValueError, "Manufacturer original"):
                verify_pdf(f)

    def test_wrong_json_fails_before_evaluation(self):
        with self.assertRaisesRegex(ValueError, "Comparison input bytes changed"):
            checked_json(b'{}', ADMITTED_SHA)

    @unittest.skipUnless(os.environ.get("CA_MODULE_ORIGINAL"), "No original PDF supplied")
    def test_exact_original_and_two_pinned_comparison_inputs(self):
        pdf = Path(os.environ["CA_MODULE_ORIGINAL"])
        u = Path(os.environ["CA_MODULE_COMPARATOR"]).read_bytes()
        a = Path(os.environ["CA_MODULE_ADMITTED"]).read_bytes()
        expected = json.loads((HERE / "receipt.json").read_bytes())
        self.assertEqual(replay(pdf, u, a), expected)
        self.assertEqual(expected["source"]["physicalPages"], 55)
        self.assertEqual(expected["comparison"]["upstream"]["comparatorEditionPageCount"], 29)
        self.assertEqual(expected["comparison"]["selectedNewEditionPairsVerified"], 1)
        self.assertIsNone(expected["source"]["printedEditionDateVerified"])
        self.assertEqual(set(expected["row"]), {"referenceAsPrinted", "designationAsPrinted", "physicalPdfPage", "sourceLocation"})

    @unittest.skipUnless(os.environ.get("CA_MODULE_ORIGINAL"), "No original input set supplied")
    def test_duplicate_existing_original_or_wrong_candidate_pair_rejected(self):
        u = json.loads(Path(os.environ["CA_MODULE_COMPARATOR"]).read_bytes())
        a = json.loads(Path(os.environ["CA_MODULE_ADMITTED"]).read_bytes())
        candidate = next(r for r in u["records"] if r["edition_id"] == "ca-2025" and r["reference_number"] == "87509")
        a_modified = copy.deepcopy(a)
        a_modified["sources"][0]["sha256"] = candidate["source_pdf_sha256"]
        with self.assertRaisesRegex(ValueError, "duplicate an admitted catalogue source"):
            verify_comparison(u, a_modified)
        candidate["source_page"] = 7
        with self.assertRaisesRegex(ValueError, "Comparator pair changed"):
            verify_comparison(u, a)
