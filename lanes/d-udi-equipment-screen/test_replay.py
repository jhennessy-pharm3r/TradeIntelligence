"""Focused source and copy guards; original replay is an explicit operator test."""
import json
from pathlib import Path
import unittest
import replay

HERE=Path(__file__).resolve().parent
RECEIPT=json.loads((HERE/"receipt.json").read_text())
RUNTIME=json.loads((HERE/"runtime.json").read_text())
ADMITTED=RECEIPT["admitted"][0]


class EvidenceTest(unittest.TestCase):
    def test_partition_and_sensitive_negative_data_not_projected(self):
        p=RECEIPT["population"]
        self.assertEqual(p["previously_verified"]+p["newly_verified"]+p["scope_unresolved"]+
            p["outside_or_excluded_total"]+p["unassessed_for_publication"],162)
        self.assertEqual((p["newly_verified"],p["scope_unresolved"],p["outside_or_excluded_total"],
            p["unassessed_for_publication"],p["unavailable"],p["conflicting_exact_pairs"]),(1,1,21,122,0,0))
        self.assertEqual(p["http_originals_checked"],2*len(RECEIPT["selector_receipts"]))
        for receipt in RECEIPT["selector_receipts"]:
            self.assertEqual(set(receipt),{"ordinal","bytes_per_selector","sha256_per_selector","di_http",
                "record_key_http","disposition"})
        self.assertEqual(len(RUNTIME["previousExactPairs"]),17)
        self.assertEqual(RUNTIME["newInstrument"]["primaryDi"],ADMITTED["primary_di"])
        self.assertNotIn("selector_receipts",RUNTIME)
        for field in ["deviceDescription","deviceHCTP","otherIdentifiers","deviceKit","dunsNumber","gmdnTerms"]:
            self.assertNotIn(field,json.dumps(RECEIPT))
            self.assertNotIn(field,json.dumps(RUNTIME))

    def test_exact_selectors_reject_different_bytes_or_wrong_primary(self):
        base={"device_identifier":ADMITTED["primary_di"],"public_device_record_key":ADMITTED["public_record_key"]}
        with self.assertRaisesRegex(ValueError,"bytes"):
            replay.record(base,25,{"di":b"{}","record_key":b"[]"})
        wrong={"gudid":{"device":{"identifiers":{"identifier":[{"deviceIdType":"Primary","deviceId":"0"*14}]},
              "publicDeviceRecordKey":ADMITTED["public_record_key"]}}}
        raw=json.dumps(wrong).encode()
        with self.assertRaisesRegex(ValueError,"key differs"):
            replay.record(base,25,{"di":raw,"record_key":raw})

    def test_kit_with_correct_selectors_is_rejected_without_returning_identity(self):
        base={"device_identifier":ADMITTED["primary_di"],"public_device_record_key":ADMITTED["public_record_key"]}
        body={"gudid":{"device":{"identifiers":{"identifier":[{"deviceIdType":"Primary",
            "deviceId":ADMITTED["primary_di"]}]},"publicDeviceRecordKey":ADMITTED["public_record_key"],
            "deviceRecordStatus":"Published","deviceKit":True}}}
        raw=json.dumps(body).encode()
        packet,admitted=replay.record(base,25,{"di":raw,"record_key":raw})
        self.assertEqual(packet["disposition"],"excluded_filed_as_kit")
        self.assertIsNone(admitted)
        self.assertNotIn(ADMITTED["primary_di"],json.dumps(packet))


if __name__=="__main__":
    unittest.main()
