import copy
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


    def exact_receipt_fixture(self):
        q = w.request()
        rows = [{**r, "status": "held_unattempted"} for r in q["documents"]]
        target = rows[0]
        target.update(status="held_exact_original_page_witnesses",
                      attemptedAtUtc="2026-12-07T13:00:00.000Z",
                      retrievedAtUtc="2026-12-07T13:00:01.000Z",
                      finalUrl=target["url"], observedSha256=target["expectedSha256"], bytes=123,
                      pageCount=target["expectedPages"], textPages=1,
                      referenceWitnesses=[{"ref": ref, "tokenPages": [1], "labelCandidatePages": []}
                                          for ref in target["refs"]],
                      termPageCandidates={"antibody": [1]}, headingPageCandidates={})
        report = {"scope": w.SCOPE, "reviewLedger": q["reviewLedger"], "status": "complete",
                  "stopReason": "budget", "rows": rows, "summary": w.summarize(rows)}
        self.assertEqual(w.validate(report, q)["exactOriginalPageWitnesses"], 1)
        return report, q

    def test_nested_output_allowlists(self):
        report, q = self.exact_receipt_fixture()
        for mutate in (
            lambda x: x.update(rawText="protected text"),
            lambda x: x["summary"].update(rawText="protected text"),
            lambda x: x["rows"][0]["referenceWitnesses"][0].update(rawText="protected text"),
            lambda x: x["rows"][0]["referenceWitnesses"][0].update(role="supplied-component"),
            lambda x: x["rows"][0]["termPageCandidates"].update(rawText=[1]),
        ):
            bad = copy.deepcopy(report)
            mutate(bad)
            with self.assertRaises(ValueError):
                w.validate(bad, q)

    def test_acquired_provenance_required_and_consistent(self):
        report, q = self.exact_receipt_fixture()
        for field in ("finalUrl", "retrievedAtUtc", "bytes", "observedSha256"):
            bad = copy.deepcopy(report)
            del bad["rows"][0][field]
            with self.assertRaises(ValueError):
                w.validate(bad, q)
        for field, value in (("bytes", -1), ("bytes", True), ("observedSha256", "not a digest"),
                             ("retrievedAtUtc", "2026-12-07T12:59:59.999Z"),
                             ("finalUrl", "https://example.org/file.pdf")):
            bad = copy.deepcopy(report)
            bad["rows"][0][field] = value
            with self.assertRaises(ValueError):
                w.validate(bad, q)

    def test_unavailable_and_unattempted_cannot_claim_provenance(self):
        q = w.request()
        rows = [{**r, "status": "held_unattempted"} for r in q["documents"]]
        rows[0].update(status="held_original_unavailable", attemptedAtUtc="2026-12-07T13:00:00.000Z",
                       errorType="HTTPError", httpStatus=404)
        report = {"scope": w.SCOPE, "reviewLedger": q["reviewLedger"], "status": "complete",
                  "stopReason": "budget", "rows": rows, "summary": w.summarize(rows)}
        self.assertEqual(w.validate(report, q)["runtimeAdmissions"], 0)
        for index in (0, 1):
            for field, value in (("bytes", -1), ("observedSha256", "not a digest"),
                                 ("finalUrl", rows[index]["url"]), ("retrievedAtUtc", "2026-12-07T13:00:01.000Z")):
                bad = copy.deepcopy(report)
                bad["rows"][index][field] = value
                with self.assertRaises(ValueError):
                    w.validate(bad, q)

    def test_parse_failure_retains_original_provenance(self):
        report, q = self.exact_receipt_fixture()
        row = report["rows"][0]
        for field in ("pageCount", "textPages", "referenceWitnesses", "termPageCandidates", "headingPageCandidates"):
            del row[field]
        row.update(status="held_parse_failed", errorType="CalledProcessError")
        report["summary"] = w.summarize(report["rows"])
        self.assertEqual(w.validate(report, q)["exactOriginalPageWitnesses"], 0)
        del row["bytes"]
        with self.assertRaises(ValueError):
            w.validate(report, q)

if __name__ == "__main__":
    unittest.main()
