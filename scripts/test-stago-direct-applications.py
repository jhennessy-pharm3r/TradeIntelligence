import importlib.util,pathlib,unittest,io,zipfile
p=pathlib.Path(__file__).with_name("replay-stago-direct-applications.py")
s=importlib.util.spec_from_file_location("direct",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class DirectReplayTest(unittest.TestCase):
    def test_public_denominators_and_material_crosswalk(self):
        data,direct,cohort=m.input_cohort()
        self.assertEqual((len(direct),len(cohort)),(35,34))
        self.assertNotIn("DEN180017",cohort)
        self.assertEqual(data["summary"]["listingReferences"],34)
        self.assertEqual(data["summary"]["primaryCodeListings"],16)
        self.assertEqual(data["summary"]["subsequentCodeListings"],18)
        self.assertEqual(data["summary"]["udiReferences"],8)
    def test_bounded_archive_preserves_missing_keys(self):
        fields="KNUMBER|APPLICANT|DEVICENAME|DECISIONDATE|DECISION|PRODUCTCODE|TYPE\n"
        row="K111822|Diagnostica Stago, Inc.|STA(R) - LIQUID ANTI-XA, MULTI HEP CALIBRATOR, QUALITY HNF / UFH, QUALITY HBPM / LMWH|10/26/2011|SESE|KFF|Traditional\n"
        other="K999999|Unrelated|Unrelated|01/01/2020|SESE|ABC|Traditional\n"
        buf=io.BytesIO()
        with zipfile.ZipFile(buf,"w") as z:z.writestr("pmn96cur.txt",fields+row+other)
        result=m.capture(buf.getvalue())
        self.assertEqual(result["coverage"]["reviewed"],34)
        self.assertEqual(result["coverage"]["archiveMatched"],1)
        self.assertEqual(result["coverage"]["integrated"],0)
        self.assertEqual(result["coverage"]["upstreamFieldsAgree"],1)
        self.assertFalse(any(r["application"]=="K999999" for r in result["rows"]))
        hit=next(r for r in result["rows"] if r["application"]=="K111822")
        self.assertEqual(hit["publicationStatus"],"held")
        self.assertEqual(hit["htmlStatus"],"fields-match")
if __name__=="__main__":unittest.main()
