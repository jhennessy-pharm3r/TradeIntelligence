import importlib.util,json,pathlib,unittest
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
if __name__=="__main__":unittest.main()
