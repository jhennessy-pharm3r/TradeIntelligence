import importlib.util,json,pathlib,signal,time,unittest,tempfile,copy
from unittest.mock import patch
p=pathlib.Path(__file__).with_name("capture-biocytex-remaining-details.py")
s=importlib.util.spec_from_file_location("remaining",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class CohortTest(unittest.TestCase):
    def test_pinned_denominator_and_no_repeat_kit(self):
        raw=m.PRIOR.read_bytes()
        self.assertEqual(m.hashlib.sha256(raw).hexdigest(),m.PIN)
        j=json.loads(raw)
        rows=m.remaining(j)
        self.assertEqual(len(rows),74)
        self.assertFalse({x["ref"] for x in rows}&{x["ref"] for x in j["kitDetails"]})
    def test_status_counts_distinguish_missing_and_unattempted(self):
        a=m.summarize([{"status":"held_unattempted"},{"status":"held_detail_unavailable"},{"status":"original_acquired","exactReferenceField":True,"statusFields":["RUO"],"publisherPdfPointers":["a","a"]}])
        self.assertEqual((a["attempted"],a["originalResponses"],a["exactReferenceFields"],a["unattempted"],a["distinctPdfPointers"]),(2,1,1,1,1))
    def test_hard_deadline_interrupts_blocking_fetch_and_restores_signal(self):
        old=signal.getsignal(signal.SIGALRM)
        with patch.object(m.detail,"fetch",side_effect=lambda url:time.sleep(3)):
            with self.assertRaises(m.AcquisitionDeadline):
                m.fetch_before("https://www.biocytex.com/",time.monotonic()+0.04)
        self.assertEqual(signal.getitimer(signal.ITIMER_REAL),(0.0,0.0))
        self.assertIs(signal.getsignal(signal.SIGALRM),old)
    def test_expired_budget_does_not_fetch_and_success_keeps_exact_result(self):
        with patch.object(m.detail,"fetch",return_value=("u",b"data","utf-8","stamp")) as fetch:
            with self.assertRaises(m.AcquisitionDeadline):
                m.fetch_before("u",time.monotonic()-1)
            fetch.assert_not_called()
            self.assertEqual(m.fetch_before("u",time.monotonic()+1),("u",b"data","utf-8","stamp"))
    def test_projection_crosses_absolute_deadline_and_finalizes_held_row(self):
        clock=[0.0]
        def project(page,ref):
            clock[0]=30.01
            return {"exactReferenceField":True,"statusFields":["RUO"],"publisherPdfPointers":[],"disposition":"held_reference_field_verified"}
        with tempfile.TemporaryDirectory() as tmp:
            output=pathlib.Path(tmp)/"receipt.json"
            with patch.object(m.time,"monotonic",side_effect=lambda:clock[0]),patch.object(m.time,"sleep"),patch.object(m,"fetch_before",return_value=("https://www.biocytex.com/",b"data","utf-8","stamp")) as fetch,patch.object(m.detail,"parse",return_value=None),patch.object(m.detail,"detail",side_effect=project):
                report=m.run_capture(output,30)
            self.assertEqual(fetch.call_count,1)
            self.assertEqual(report,json.loads(output.read_text()))
            self.assertEqual(report["status"],"bounded_capture_complete")
            self.assertEqual(report["stopReason"],"budget")
            self.assertEqual(report["rows"][0]["status"],"held_detail_unavailable")
            self.assertEqual(report["rows"][0]["errorType"],"AcquisitionDeadline")
            self.assertNotIn("sha256",report["rows"][0])
            self.assertNotIn("exactReferenceField",report["rows"][0])
            self.assertEqual(report["summary"]["attempted"],1)
            self.assertEqual(report["summary"]["originalResponses"],0)
            self.assertEqual(report["summary"]["unattempted"],73)
            self.assertEqual(m.validate_final_receipt(report,m.pinned_cohort()),report["summary"])
            pending=copy.deepcopy(report);pending["status"]="capture_in_progress"
            with self.assertRaises(ValueError):m.validate_final_receipt(pending,m.pinned_cohort())
            incorrect=copy.deepcopy(report);incorrect["summary"]["originalResponses"]=1
            with self.assertRaises(ValueError):m.validate_final_receipt(incorrect,m.pinned_cohort())
            partial=copy.deepcopy(report);partial["rows"][0]["sha256"]="a"*64
            with self.assertRaises(ValueError):m.validate_final_receipt(partial,m.pinned_cohort())
    def test_reject_malformed_terminal_receipts(self):
        report=json.loads((m.ROOT/"docs/audits/biocytex-remaining-detail-original-receipt-2026-12-04.json").read_text())
        cohort=m.pinned_cohort()
        invalid=[
            lambda r:r.update(finishedAtUtc="not a timestamp"),
            lambda r:r["rows"][0].update(retrievedAtUtc="2020-01-01T00:00:00.000Z"),
            lambda r:r["rows"][-1].update(retrievedAtUtc="not UTC"),
            lambda r:r["rows"][0].update(statusFields=["invented status"]),
            lambda r:r["rows"][0].update(publisherPdfPointers=["https://example.invalid/not-a-pdf"]),
            lambda r:r["rows"][0].update(publisherPdfPointers=["https://www.biocytex.com/not-a-pdf"]),
        ]
        for corrupt in invalid:
            with self.subTest(case=invalid.index(corrupt)):
                malformed=copy.deepcopy(report)
                corrupt(malformed)
                malformed["summary"]=m.summarize(malformed["rows"])
                with self.assertRaises(ValueError):m.validate_final_receipt(malformed,cohort)
        malformed=copy.deepcopy(report)
        malformed.update(stopReason="publisher_rate_limit")
        malformed["rows"][-1].update(httpStatus=429)
        with self.assertRaises(ValueError):m.validate_final_receipt(malformed,cohort)

    def test_capture_accepts_actual_terminal_held_429(self):
        error=m.urllib.error.HTTPError("https://www.biocytex.com/",429,"rate limited",None,None)
        with tempfile.TemporaryDirectory() as tmp, patch.object(m.time,"sleep"), patch.object(m,"fetch_before",side_effect=error) as fetch:
            report=m.run_capture(pathlib.Path(tmp)/"receipt.json",30)
            self.assertEqual(fetch.call_count,1)
            self.assertEqual(report["stopReason"],"publisher_rate_limit")
            self.assertEqual(report["rows"][0]["status"],"held_detail_unavailable")
            self.assertEqual(report["rows"][0]["httpStatus"],429)
            self.assertEqual(report["summary"]["unattempted"],73)
            self.assertEqual(m.validate_final_receipt(report,m.pinned_cohort()),report["summary"])

    def test_validate_original_pinned_capture(self):
        report=json.loads((m.ROOT/"docs/audits/biocytex-remaining-detail-original-receipt-2026-12-04.json").read_text())
        self.assertEqual(m.validate_final_receipt(report,m.pinned_cohort())["originalResponses"],74)
if __name__=="__main__":unittest.main()
