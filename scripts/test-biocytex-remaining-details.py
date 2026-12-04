import importlib.util,json,pathlib,signal,time,unittest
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
if __name__=="__main__":unittest.main()
