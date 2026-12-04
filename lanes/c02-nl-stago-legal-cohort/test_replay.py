import json
import os
from pathlib import Path
import unittest

from replay import CANDIDATES, HERE, NS, parse_gleif, parse_ted, replay

RECEIPT=json.loads((HERE/"receipt.json").read_bytes())


def notice():
    declarations=' '.join(f'xmlns:{tag}="{uri}"' for tag,uri in NS.items())
    def company(identifier,name,registration):
        return f'''<efac:Organization><efac:Company>
        <cac:PartyIdentification><cbc:ID schemeName="organization">{identifier}</cbc:ID></cac:PartyIdentification>
        <cac:PartyName><cbc:Name>{name}</cbc:Name></cac:PartyName>
        <cac:PostalAddress><cac:StreetName>not-projected</cac:StreetName><cac:Country>
        <cbc:IdentificationCode>NLD</cbc:IdentificationCode></cac:Country></cac:PostalAddress>
        <cac:PartyLegalEntity><cbc:CompanyID>{registration}</cbc:CompanyID></cac:PartyLegalEntity>
        </efac:Company></efac:Organization>'''
    return f'''<ContractAwardNotice xmlns="urn:oasis:names:specification:ubl:schema:xsd:ContractAwardNotice-2" {declarations}>
      <ext:UBLExtensions><ext:UBLExtension><ext:ExtensionContent><efext:EformsExtension>
      <efac:NoticeResult><efac:TenderingParty><efac:Tenderer><cbc:ID>ORG-0002</cbc:ID>
      </efac:Tenderer></efac:TenderingParty></efac:NoticeResult>
      <efac:Organizations>
      {company("ORG-0001","Leids Universitair Medisch Centrum (LUMC)","BUYER-CONTROL-NOT-PROJECTED")}
      {company("ORG-0002","Stago BNL B.V.","28057968")}
      </efac:Organizations>
      <efac:Publication><efbc:NoticePublicationID>00516330-2026</efbc:NoticePublicationID>
      <efbc:PublicationDate>2026-07-27+02:00</efbc:PublicationDate></efac:Publication>
      </efext:EformsExtension></ext:ExtensionContent></ext:UBLExtension></ext:UBLExtensions>
      <cbc:CustomizationID>eforms-sdk-1.13</cbc:CustomizationID>
      <cbc:NoticeTypeCode>veat</cbc:NoticeTypeCode><cbc:IssueDate>2026-07-23+02:00</cbc:IssueDate>
      </ContractAwardNotice>'''.encode()


def gleif(data):
    return json.dumps({"data":data,"meta":{"pagination":{
        "currentPage":1,"lastPage":1,"perPage":10,"total":len(data)},
        "goldenCopy":{"publishDate":"2026-12-03T16:00:00Z"}}}).encode()


class DutchCohortTests(unittest.TestCase):
    def test_filed_party_and_generic_identifier_not_register_join(self):
        projection=parse_ted(notice())
        self.assertEqual(projection["registrationIdentifierAsFiled"],"28057968")
        self.assertIsNone(projection["identifierAuthorityAsFiled"])
        self.assertEqual(projection["noticeTypeAsFiled"],"veat")
        self.assertNotIn("not-projected",json.dumps(projection))
        self.assertNotIn("BUYER-CONTROL-NOT-PROJECTED",json.dumps(projection))
        self.assertEqual(RECEIPT["ledgerDenominator"]["verifiedPrimaryRegistryJoins"],0)

    def test_near_party_number_and_role_fail_closed(self):
        cases=((b"Stago BNL B.V.",b"Stago Netherlands B.V.","tenderer name"),
               (b">28057968<",b">28057969<","registration field"),
               (b'<cbc:ID>ORG-0002</cbc:ID>',b'<cbc:ID>ORG-0001</cbc:ID>',"tenderer reference"),
               (b">veat<",b">can-standard<","ex-ante notice"))
        for old,new,reason in cases:
            with self.subTest(reason=reason),self.assertRaisesRegex(ValueError,reason):
                parse_ted(notice().replace(old,new))

    def test_wrong_publication_or_unverified_identifier_scheme_fails(self):
        with self.assertRaisesRegex(ValueError,"published notice"):
            parse_ted(notice().replace(b"00516330-2026",b"00516331-2026"))
        with self.assertRaisesRegex(ValueError,"registration field or authority"):
            parse_ted(notice().replace(b"<cbc:CompanyID>28057968",b'<cbc:CompanyID schemeID="test">28057968'))

    def test_empty_search_is_per_exact_literal_not_registry_nonexistence(self):
        for key in CANDIDATES:
            self.assertEqual(parse_gleif(key,gleif([]))["total"],0)
            with self.assertRaisesRegex(ValueError,"nonempty"):
                parse_gleif(key,gleif([{}]))
        with self.assertRaisesRegex(ValueError,"positive LEI query control"):
            parse_gleif("control",gleif([]))

    def test_all_original_pairs(self):
        paths=os.getenv("NL_STAGO_LEGAL_ORIGINALS")
        if not paths:
            self.skipTest("No captured source directories provided")
        for a in paths.split(os.pathsep):
            self.assertEqual(replay(Path(a)),RECEIPT)
