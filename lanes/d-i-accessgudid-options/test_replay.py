from copy import deepcopy
from hashlib import sha256
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, skipUnless

from replay import COHORT, build, checked, check_no_overlap, pair

_, DI, KEY, _, _ = COHORT[0]


def synthetic():
    return {"gudid":{"device":{
        "identifiers":{"identifier":[{"deviceId":DI,"deviceIdType":"Primary","deviceIdIssuingAgency":"GS1"}]},
        "publicDeviceRecordKey":KEY,"companyName":"DIAGNOSTICA STAGO","brandName":"Fixture option label",
        "versionModelNumber":"01234","catalogNumber":None,"devicePublishDate":"2020-01-01T00:00:00.000Z",
        "publicVersionDate":"2021-01-01T00:00:00.000Z","publicVersionNumber":2,"deviceRecordStatus":"Published",
        "privateFixture":"must not appear","links":["also not selected"],
    }}}


class OptionIdentityTests(TestCase):
    def test_distinguish_exact_model_and_explicit_null_without_private_fields(self):
        f=synthetic()
        observed=pair(f,f,DI,KEY)
        self.assertEqual(observed["versionModelNumber"],"01234")
        self.assertIsNone(observed["catalogNumber"])
        self.assertNotIn("must not appear",json.dumps(observed))
        self.assertNotIn("links",observed)

    def test_missing_catalogue_guessed_ref_and_status_fail(self):
        for mutation in ("missing","filled","retired"):
            f=synthetic(); d=f["gudid"]["device"]
            if mutation=="missing": del d["catalogNumber"]
            elif mutation=="filled": d["catalogNumber"]=d["versionModelNumber"]
            else: d["deviceRecordStatus"]="Retired"
            with self.subTest(mutation=mutation),self.assertRaises((KeyError,ValueError)):
                pair(f,f,DI,KEY)

    def test_matching_label_is_not_another_di_key_or_selector(self):
        f=synthetic()
        with self.assertRaisesRegex(ValueError,"exact DI and public key"):
            pair(f,f,COHORT[1][1],COHORT[1][2])
        wrong=deepcopy(f)
        wrong["gudid"]["device"]["versionModelNumber"]="01239"
        with self.assertRaisesRegex(ValueError,"selector disagreement"):
            pair(f,wrong,DI,KEY)
        wrong=deepcopy(f)
        ids=wrong["gudid"]["device"]["identifiers"]["identifier"]
        ids.append(dict(ids[0]))
        with self.assertRaisesRegex(ValueError,"one primary DI"):
            pair(wrong,wrong,DI,KEY)

    def test_stage_boundary_does_not_reuse_earlier_di_or_key(self):
        row=pair(synthetic(),synthetic(),DI,KEY)
        with self.assertRaisesRegex(ValueError,"earlier four"):
            check_no_overlap([row],[{"identity":row}])
        with self.assertRaisesRegex(ValueError,"Duplicate DI"):
            check_no_overlap([row,row],[])

    def test_changed_bytes_fail_and_malformed_json_is_rejected(self):
        with TemporaryDirectory() as root:
            f=Path(root)/"source.json"
            extra=b'{"duplicate":1,"duplicate":2}'
            f.write_bytes(extra)
            with self.assertRaisesRegex(ValueError,"Unreviewed original bytes"):
                checked(f,len(extra),"0"*64)
            with self.assertRaisesRegex(ValueError,"duplicate JSON key"):
                checked(f,len(extra),sha256(extra).hexdigest())

    @skipUnless(os.environ.get("GUDID_OPTION_ORIGINALS") and os.environ.get("GUDID_OPTION_LEGACY"),
                "exact originals not supplied")
    def test_both_selectors_and_the_exact_upstream_blob_replay_byte_identically(self):
        out=build(Path(os.environ["GUDID_OPTION_LEGACY"]).read_bytes(),Path(os.environ["GUDID_OPTION_ORIGINALS"]))
        raw=(json.dumps(out,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(raw,Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual([k["upstreamRecordOrdinal"] for k in out["records"]],[29,32,33])
        self.assertTrue(all(r["identity"]["catalogNumber"] is None for r in out["records"]))
