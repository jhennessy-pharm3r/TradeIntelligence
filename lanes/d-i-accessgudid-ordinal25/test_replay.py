import copy
import json
import os
from pathlib import Path
import unittest

import replay as r

HERE = Path(__file__).parent
receipt = json.loads((HERE/"receipt.json").read_bytes())
code_name = "INSTRUMENT, COAGULATION, AUTOMATED"
title = "AccessGUDID - DEVICE: ST art® (" + r.PAIR[0] + ")"


def body(**changes):
    expected = receipt["identity"]
    fields = {"publicDeviceRecordKey":expected["publicDeviceRecordKey"], "brandName":expected["brand"],
              "companyName":expected["reportedLabeler"], "versionModelNumber":expected["versionModelNumber"],
              "catalogNumber":None, "deviceDescription":None,
              "deviceRecordStatus":"Published",
              "devicePublishDate":expected["devicePublishDate"]+"T00:00:00.000Z",
              "publicVersionNumber":expected["publicVersionNumber"],
              "publicVersionDate":expected["publicVersionDate"]+"T00:00:00.000Z",
              "identifiers":{"identifier":[{"deviceId":r.PAIR[0], "deviceIdType":"Primary","deviceIdIssuingAgency":"GS1"}]},
              "productCodes":{"fdaProductCode":[{"productCode":"GKP","productCodeName":code_name}]}}
    fields.update(changes)
    return json.dumps({"gudid":{"device":fields}}).encode()


def table(*rows):
    return ("<table>"+"".join("<tr><th>"+a+"</th><td>"+b+"</td></tr>" for a,b in rows)+"</table>").encode()


nlm = ("<title>"+title+"</title>").encode()+table(("Product Code","Product Code Name"),("GKP",code_name))
fda = table(("Product Code","GKP"),("Device",code_name.lower()),("Regulation Number","864.5400"),("Device Class","2"))


class VerifyExactLabel(unittest.TestCase):
    def test_selected_metadata_only_separate_context(self):
        exact = body(ignoredUnverifiedField="not-published")
        fields, qualifier = r.source_fields(exact,exact,nlm,fda)
        self.assertEqual(fields,receipt["identity"])
        self.assertEqual(qualifier,receipt["codeContext"])
        self.assertNotIn("ignoredUnverifiedField",fields)
        self.assertIsNone(fields["catalogNumber"])
        self.assertEqual(receipt["counts"]["independentExactEquipmentWitnesses"],0)
        self.assertEqual(receipt["counts"]["newReaderRows"],0)

    def test_two_selectors_are_exact_and_not_a_key_alias(self):
        exact = body()
        altered = body(publicDeviceRecordKey="0"*8+"-0000-0000-0000-"+"0"*12)
        with self.assertRaisesRegex(ValueError,"different bytes"):
            r.source_fields(exact,altered,nlm,fda)
        with self.assertRaisesRegex(ValueError,"wrong exact record"):
            r.source_fields(altered,altered,nlm,fda)

    def test_exact_html_not_title_alone_and_not_another_code(self):
        exact = body()
        for controls,message in [
            ((nlm.replace(r.PAIR[0].encode(),b"03607450582308"),fda),"exact DI heading"),
            ((nlm.replace(b">GKP<",b">JPA<"),fda),"wrong or duplicated"),
            ((nlm+table(("GKP",code_name)),fda),"wrong or duplicated"),
            ((nlm,fda.replace(b">GKP<",b">JPA<")),"classification fields"),
            ((nlm,fda+table(("Product Code","GKP"))),"classification fields"),
        ]:
            with self.assertRaisesRegex(ValueError,message):
                r.source_fields(exact,exact,*controls)

    def test_no_manufactured_catalogue_or_description_from_code_or_model(self):
        filled = body(catalogNumber=receipt["identity"]["versionModelNumber"])
        with self.assertRaisesRegex(ValueError,"catalogue null"):
            r.source_fields(filled,filled,nlm,fda)
        wrong_scope = body(deviceDescription="unverified-text")
        with self.assertRaisesRegex(ValueError,"description state"):
            r.source_fields(wrong_scope,wrong_scope,nlm,fda)

    @unittest.skipUnless(os.environ.get("STAGO_ORDINAL25_ORIGINALS"),"requires local source bytes")
    def test_pinned_real_source_replay(self):
        d = Path(os.environ["STAGO_ORDINAL25_ORIGINALS"])
        self.assertEqual(r.replay(d,(d/"legacy.json").read_bytes(),receipt),
                         {"state":r.SCOPE,"checkedResponses":4,"labelIdentityMatches":1,
                          "exactIndependentEquipmentWitnesses":0,"newReaderRows":0})
        wrong_digest = copy.deepcopy(receipt)
        wrong_digest["captures"][2]["sha256"]="0"*64
        with self.assertRaisesRegex(ValueError,"fingerprint mismatch"):
            r.replay(d,(d/"legacy.json").read_bytes(),wrong_digest)


if __name__ == "__main__":
    unittest.main()
