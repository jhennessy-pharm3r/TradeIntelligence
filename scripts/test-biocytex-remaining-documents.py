import importlib.util, pathlib, tempfile, unittest, urllib.error
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("remaining",pathlib.Path(__file__).with_name("capture-biocytex-remaining-documents.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class RemainingTests(unittest.TestCase):
    def test_exact_remaining_and_reverse_denominator(self):
        q,prior,pin=m.request()
        previous={r["requestedUrl"] for r in prior["rows"]}
        new={r["url"] for r in q["documents"]}
        self.assertEqual((len(previous),len(new),len(previous|new)),(20,99,119))
        self.assertFalse(previous&new)
        self.assertEqual([m.priority(x["url"]) for x in q["documents"]],sorted(m.priority(x["url"]) for x in q["documents"]))
        self.assertEqual(len(pin),40)

    def test_rate_limit_preserves_denominator_without_repeat(self):
        q,prior,pin=m.request()
        with tempfile.TemporaryDirectory() as d,patch.object(m.m.time,"sleep"),patch.object(m.m,"retrieve",side_effect=urllib.error.HTTPError(q["documents"][0]["url"],429,"limit",None,None)) as call:
            r=m.run(pathlib.Path(d)/"receipt.json",q,prior,pin)
        self.assertEqual(call.call_count,1)
        self.assertEqual(r["stopReason"],"publisher_rate_limit")
        self.assertEqual(r["summary"]["attempted"],1)
        self.assertEqual(r["summary"]["unattempted"],98)
        self.assertEqual(r["combinedCoverage"]["totalAcquiredUrls"],20)
        self.assertEqual(r["combinedCoverage"]["unacquiredUrls"],99)
        self.assertEqual(r["combinedCoverage"]["runtimeAdmissions"],0)
        self.assertEqual(m.validate(r,q,prior,pin),r["combinedCoverage"])
        r["combinedCoverage"]["newAcquiredUrls"]=99
        with self.assertRaises(ValueError):m.validate(r,q,prior,pin)

    def test_cross_receipt_body_deduplication(self):
        q,prior,pin=m.request()
        digest=prior["rows"][0]["sha256"]
        report={"rows":[{"status":"original_pdf_unparsed","sha256":digest},{"status":"original_pdf_parsed","sha256":"f"*64},{"status":"held_unattempted"}]}
        p=m.project(report,q,prior,pin)["combinedCoverage"]
        self.assertEqual(p["newAcquiredUrls"],2)
        self.assertEqual(p["newDistinctOriginalHashes"],2)
        self.assertEqual(p["sharedOriginalHashes"],1)
        self.assertEqual(p["combinedDistinctOriginalHashes"],20)
        self.assertEqual(p["totalAcquiredUrls"],22)

if __name__=="__main__":unittest.main()
