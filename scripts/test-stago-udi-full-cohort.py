import importlib.util, pathlib, unittest
spec=importlib.util.spec_from_file_location("replay",pathlib.Path(__file__).with_name("replay-stago-udi-full-cohort.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
KEY="39140ace-225f-4e9b-8de2-d3862f13b489"
class Tests(unittest.TestCase):
 def test_primary_not_package_and_omits_protected_fields(self):
    r={"public_device_record_key":KEY,"identifiers":[{"type":"Package","id":"0002"},{"type":"Primary","id":"0001"}],"company_name":"A","brand_name":"B","product_codes":[{"code":"DAP"}],"premarket_submissions":[{"submission_number":"K000001","supplement_number":"000"}],"gmdn_terms":[{"definition":"PROTECTED"}],"customer_contacts":["PRIVATE"]}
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
 def test_disagreement_retains_both_minimized_projections_and_all_changed_fields(self):
    a={"di":"0001","key":KEY,"recordStatus":"Published","devicePublishDate":"2020-01-01","packageIdentifiers":[{"di":"0002"}]}
    b={**a,"recordStatus":"Changed","devicePublishDate":"2020-02-01","packageIdentifiers":[{"di":"0003"}]}
    r=m.reconcile_nlm_selectors(a,b,("0001",KEY))
    self.assertEqual(r["nlmDifferences"],["devicePublishDate","packageIdentifiers","recordStatus"])
    self.assertEqual(r["nlmSelectorProjections"],{"di":a,"record_key":b})
    self.assertEqual(r["nlmExpectedPairMatched"],{"di":True,"record_key":True})
    self.assertEqual(m.reconcile_nlm_selectors(a,a,("0001",KEY))["nlmStatus"],"dual-selector-exact-pair-matched")
 def test_partial_selector_preserves_successful_projection_and_attempts_other_selector(self):
    from urllib.error import HTTPError
    d={"gudid":{"device":{"publicDeviceRecordKey":KEY,"companyName":"A","identifiers":{"identifier":[{"deviceId":"0001","deviceIdType":"Primary"}]}}}}
    for fail in ["di","record_key"]:
        calls=[]
        def fetcher(url,query):
            selector=next(iter(query));calls.append(selector)
            if selector==fail:raise HTTPError(url,404,"missing",{},None)
            return d,{"sha256":"pin"}
        row,stop=m.capture_nlm_pair({"di":"0001","key":KEY},fetcher,lambda _:None)
        self.assertEqual(calls,["di","record_key"]);self.assertFalse(stop)
        self.assertEqual(row["nlmStatus"],"partial-selector-review")
        self.assertEqual(row["nlmSelectorErrors"][fail]["httpStatus"],404)
        good="di" if fail=="record_key" else "record_key"
        self.assertEqual(row["nlmSelectorProjections"][good]["di"],"0001")
        self.assertTrue(row["nlmExpectedPairMatched"][good])
    calls=[]
    def limited(url,query):
        calls.append(next(iter(query)));raise HTTPError(url,429,"limited",{},None)
    row,stop=m.capture_nlm_pair({"di":"0001","key":KEY},limited,lambda _:None)
    self.assertTrue(stop);self.assertEqual(calls,["di"])
 def test_public_device_record_key_field_and_explicit_boolean(self):
    r={"public_device_record_key":KEY,"record_key":None,"identifiers":[{"type":"Primary","id":"0001"}],"is_pm_exempt":"false"}
    p=m.openfda_projection(r)
    self.assertEqual(p["key"],KEY);self.assertEqual(p["keySourceField"],"public_device_record_key");self.assertIs(p["premarketExempt"],False)
    r["record_key"]="b9140ace-225f-4e9b-8de2-d3862f13b489"
    with self.assertRaisesRegex(ValueError,"conflicting undocumented UUID"):m.openfda_projection(r)
    with self.assertRaisesRegex(ValueError,"invalid documented primary pair"):m.openfda_projection({**r,"public_device_record_key":None,"record_key":KEY})
    r["record_key"]="162"
    self.assertEqual(m.openfda_projection(r)["key"],KEY)
    self.assertNotIn("alternateRecordKey",m.openfda_projection(r))
    self.assertIsNone(m.bool_field("unknown"))
 def test_checkpoint_retains_first_selector_and_budget_stops_before_second(self):
    import copy
    calls=[];saved=[]
    d={"gudid":{"device":{"publicDeviceRecordKey":KEY,"companyName":"A","identifiers":{"identifier":[{"deviceId":"0001","deviceIdType":"Primary"}]}}}}
    def fetcher(url,query):
        calls.append(next(iter(query)));return d,{"sha256":"pin"}
    row,stop=m.capture_nlm_pair({"di":"0001","key":KEY},fetcher,lambda _:None,may_start=lambda:not calls,save=lambda x:saved.append(copy.deepcopy(x)))
    self.assertEqual(calls,["di"]);self.assertTrue(stop)
    self.assertEqual(saved[0]["nlmSelectorProjections"]["di"]["di"],"0001")
    self.assertEqual(row["nlmStatus"],"partial-selector-review")
    self.assertEqual(row["nlmSelectorErrors"]["record_key"]["kind"],"capture-budget-exhausted")
 def test_malformed_nlm_shape_is_held_after_preserving_valid_selector(self):
    good={"gudid":{"device":{"publicDeviceRecordKey":KEY,"identifiers":{"identifier":{"deviceId":"0001","deviceIdType":"Primary"}}}}}
    for bad in [{"gudid":{"device":["NOT-FOR-OUTPUT"]}},{"gudid":{"device":{"identifiers":{"identifier":["NOT-FOR-OUTPUT"]}}}}]:
        get=lambda url,q: (bad if "record_key" in q else good,{"sha256":"fixture"})
        result,stop=m.capture_nlm_pair({"di":"0001","key":KEY},get,lambda _:None)
        self.assertFalse(stop);self.assertEqual(result["nlmStatus"],"partial-selector-review")
        self.assertEqual(result["nlmSelectorErrors"],{"record_key":{"kind":"ValueError"}})
        self.assertEqual(result["nlmSelectorProjections"]["di"]["di"],"0001")
        self.assertNotIn("NOT-FOR-OUTPUT",str(result))
 def test_nlm_packages_unit_of_use_and_other_are_distinct(self):
    payload={"gudid":{"device":{"publicDeviceRecordKey":KEY,"identifiers":{"identifier":[
      {"deviceId":"0001","deviceIdType":"Primary"},
      {"deviceId":"0002","deviceIdType":"Unit of Use","pkgQuantity":15},
      {"deviceId":"0003","deviceIdType":"Package","pkgQuantity":2,"containsDINumber":"0001"},
      {"deviceId":"0004","deviceIdType":"UNKNOWN"}]}}}}
    r=m.nlm_projection(payload)
    self.assertEqual(r["unitOfUseIdentifiers"],[{"di":"0002","type":"Unit of Use"}])
    self.assertEqual(r["packageIdentifiers"],[{"di":"0003","type":"Package","containsDI":"0001","status":None,"quantity":2}])
    self.assertEqual(r["unclassifiedNonprimaryCount"],1);self.assertNotIn("0004",str(r))
 def test_attempts_finished_is_not_a_coverage_result(self):
    seed=[{"ordinal":1,"di":"0001","key":KEY,"labeler":"A"}]
    v=m.make_payload(seed,[],[],{},None,[1],True,None)
    self.assertEqual(v["schemaVersion"],3)
    self.assertTrue(v["plannedSelectorsAttempted"])
    self.assertEqual(v["coverage"]["combinedNlmExactPairs"],0)
    self.assertEqual(v["coverage"]["admitted"],0)
 def test_checkpoint_is_atomic_and_prior_receipt_is_hash_bound(self):
    import tempfile,json
    with tempfile.TemporaryDirectory() as folder:
        p=pathlib.Path(folder)/"receipt.json"
        m.write_checkpoint(p,{"a":1});m.write_checkpoint(p,{"a":2})
        self.assertEqual(json.loads(p.read_text()),{"a":2})
        self.assertFalse(p.with_suffix(".json.tmp").exists())
        with self.assertRaises(ValueError):m.prior_receipt(p,[])
if __name__=="__main__":unittest.main()
