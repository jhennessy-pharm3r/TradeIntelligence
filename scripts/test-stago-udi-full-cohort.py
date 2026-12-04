import importlib.util, pathlib, unittest
spec=importlib.util.spec_from_file_location("replay",pathlib.Path(__file__).with_name("replay-stago-udi-full-cohort.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
KEY="39140ace-225f-4e9b-8de2-d3862f13b489"
class Tests(unittest.TestCase):
 def test_primary_not_package_and_omits_protected_fields(self):
    r={"record_key":KEY,"identifiers":[{"type":"Package","id":"0002"},{"type":"Primary","id":"0001"}],"company_name":"A","brand_name":"B","product_codes":[{"code":"DAP"}],"premarket_submissions":[{"submission_number":"K000001","supplement_number":"000"}],"gmdn_terms":[{"definition":"PROTECTED"}],"customer_contacts":["PRIVATE"]}
    p=m.openfda_projection(r)
    self.assertEqual(p["di"],"0001");self.assertEqual(p["submissions"],[{"number":"K000001","supplement":"000"}]);self.assertNotIn("PROTECTED",str(p));self.assertNotIn("PRIVATE",str(p))
    r["identifiers"]=r["identifiers"][:1]
    with self.assertRaises(ValueError):m.openfda_projection(r)
 def test_reconciliation_preserves_missing_and_new_pairs(self):
    seed=[{"ordinal":1,"di":"0001","key":KEY}];row={"di":"0001","key":KEY};extra={"di":"0002","key":"b9140ace-225f-4e9b-8de2-d3862f13b489"}
    rows,more=m.reconcile(seed,[("A",{"sha256":"pin"},[row,extra])],{})
    self.assertEqual(rows[0]["openFdaStatus"],"exact-pair-matched");self.assertEqual(rows[0]["publicationStatus"],"held");self.assertEqual(len(more),1)
    rows,more=m.reconcile(seed,[],{});self.assertEqual(rows[0]["openFdaStatus"],"not-found-or-query-unavailable")
 def test_nlm_dual_projection_and_package_distinction(self):
    d={"gudid":{"device":{"publicDeviceRecordKey":KEY,"companyName":"A","identifiers":{"identifier":[{"deviceId":"0001","deviceIdType":"Primary"},{"deviceId":"0002","deviceIdType":"Package","containsDINumber":"0001"}]},"premarketSubmissions":{"premarketSubmission":[{"submissionNumber":"K000001","supplementNumber":"000"}]}}}}
    r=m.nlm_projection(d);self.assertEqual(r["di"],"0001");self.assertEqual(r["packageIdentifiers"][0]["di"],"0002");self.assertEqual(r["submissions"][0]["number"],"K000001")
if __name__=="__main__":unittest.main()
