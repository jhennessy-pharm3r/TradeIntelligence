import importlib.util, pathlib, tempfile, unittest
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("capture",pathlib.Path(__file__).with_name("capture-biocytex-kit-documents.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

class EvidenceTests(unittest.TestCase):
    def test_pinned_denominator(self):
        q=m.pinned_request()
        self.assertEqual(len(q["documents"]),20)
        self.assertEqual(len({r["url"] for r in q["documents"]}),len(q["documents"]))
        self.assertTrue(all(m.allowed(r["url"]) for r in q["documents"]))

    def test_locator_not_filename_or_substring(self):
        p=m.analyze_text("REF: 7502\nPRIVATE SENTINEL\n17502 and 7502-A\fReference: CP010\n7502\f",2,["7502","CP010"])
        self.assertEqual(p,{"pageCount":2,"textPages":2,"referenceWitnesses":[
            {"ref":"7502","tokenPages":[1,2],"labelCandidatePages":[1]},
            {"ref":"CP010","tokenPages":[2],"labelCandidatePages":[2]}]})
        self.assertNotIn("SENTINEL",str(p))
        with self.assertRaises(ValueError):m.analyze_text("REF 7502\f",2,["7502"])

    def test_url_policy(self):
        for u in ["http://www.biocytex.com/sites/stago_biocytex/files/x.pdf","https://other.example/sites/stago_biocytex/files/x.pdf",
                  "https://www.biocytex.com@other.example/sites/stago_biocytex/files/x.pdf","https://www.biocytex.com/sites/stago_biocytex/files/%2e%2e/x.pdf",
                  "https://www.biocytex.com/sites/stago_biocytex/files/x.pdf?redirect=1"]:
            self.assertFalse(m.allowed(u),u)
        self.assertTrue(m.allowed("https://www.biocytex.com/sites/stago_biocytex/files/EN_%23insert.pdf"))

    def test_rate_limit_stops_and_keeps_remaining(self):
        q=m.pinned_request()
        import urllib.error
        with tempfile.TemporaryDirectory() as d,patch.object(m.time,"sleep"),patch.object(m,"retrieve",side_effect=urllib.error.HTTPError(q["documents"][0]["url"],429,"limit",None,None)) as call:
            r=m.run(pathlib.Path(d)/"receipt.json",q)
        self.assertEqual(call.call_count,1)
        self.assertEqual(r["stopReason"],"publisher_rate_limit")
        self.assertEqual(r["summary"]["attempted"],1)
        self.assertEqual(r["summary"]["runtimeAdmissions"],0)
        self.assertEqual(r["summary"]["unattempted"],len(q["documents"])-1)

    def test_original_unparsed_remains_held(self):
        q=m.pinned_request()
        q={**q,"documents":q["documents"][:1]}
        with tempfile.TemporaryDirectory() as d,patch.object(m.time,"sleep"),patch.object(m,"retrieve",return_value=(q["documents"][0]["url"],b"%PDF-test",m.utc())),patch.object(m,"inspect",side_effect=ValueError("private sentinel")):
            r=m.run(pathlib.Path(d)/"receipt.json",q)
        self.assertEqual(r["rows"][0]["status"],"original_pdf_unparsed")
        self.assertNotIn("private sentinel",str(r))
        self.assertEqual(r["summary"]["originalPdfs"],1)
        self.assertEqual(r["summary"]["parsedPdfs"],0)
        self.assertEqual(r["summary"]["runtimeAdmissions"],0)

if __name__=="__main__":unittest.main()
