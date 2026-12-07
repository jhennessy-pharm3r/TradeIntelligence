import hashlib
import importlib.util
import pathlib
import time
import unittest
from unittest.mock import patch

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("witnesses", HERE / "capture-biocytex-exact-page-witnesses.py")
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)

class Tests(unittest.TestCase):
    def test_exact_cohort(self):
        q = w.request()
        self.assertEqual(len(q["documents"]), 6)
        self.assertEqual(sum(r["previousContextReview"] for r in q["documents"]), 3)
        self.assertEqual(len({r["expectedSha256"] for r in q["documents"]}), 6)

    def test_page_witnesses_not_role_or_raw_text(self):
        text = "REF: CP051\n2 Reagents\nMouse IgG\nPrivate arbitrary text\n\f4 Specimen collection\nEDTA\nHeparin\n\f"
        result = w.page_witnesses(text, 2, ["CP051"])
        self.assertEqual(result["termPageCandidates"]["mouse"], [1])
        self.assertEqual(result["termPageCandidates"]["edta"], [2])
        self.assertEqual(result["headingPageCandidates"]["reagent-or-component"], [1])
        self.assertEqual(result["headingPageCandidates"]["sample-or-specimen"], [2])
        self.assertNotIn("Private arbitrary text", str(result))
        self.assertNotIn("supplied-component", str(result))
        self.assertEqual(result["referenceWitnesses"][0]["tokenPages"], [1])

    def test_changed_bytes_never_parsed(self):
        row = {"expectedSha256": hashlib.sha256(b"old").hexdigest(), "expectedPages": 1, "refs": ["X"]}
        with patch.object(w.subprocess, "run", side_effect=AssertionError("changed bytes must not be parsed")):
            result = w.inspect_matched(b"new", row, time.monotonic() + 20)
        self.assertEqual(result["status"], "held_original_changed")
        self.assertNotIn("termPageCandidates", result)

    def test_invalid_page_count(self):
        row = {"expectedSha256": hashlib.sha256(b"old").hexdigest(), "expectedPages": 1, "refs": ["X"]}
        class Result:
            stdout = b"Pages: 2\n"
        with patch.object(w.subprocess, "run", return_value=Result()) as process:
            result = w.inspect_matched(b"old", row, time.monotonic() + 20)
        self.assertEqual(result["status"], "held_page_count_mismatch")
        self.assertEqual(process.call_count, 1)

    def test_receipt_scope_and_unverified_page_rejection(self):
        q = w.request()
        rows = [{**r, "status": "held_unattempted"} for r in q["documents"]]
        report = {"scope": w.SCOPE, "reviewLedger": q["reviewLedger"], "status": "complete",
                  "stopReason": "budget", "rows": rows, "summary": w.summarize(rows)}
        self.assertEqual(w.validate(report, q)["runtimeAdmissions"], 0)
        rows[0]["termPageCandidates"] = {"antibody": [1]}
        with self.assertRaises(ValueError):
            w.validate(report, q)

if __name__ == "__main__":
    unittest.main()
