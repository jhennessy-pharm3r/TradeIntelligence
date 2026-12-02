import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import BRAND, BUSINESS_ID, BUYER, NS, NOTICE, ownership, seller_listing, ted_notice, verify


def ted_fixture():
    start = '<ubl:ContractAwardNotice '+' '.join(f'xmlns:{k}="{v}"' for k,v in NS.items())+'>'
    def field(prefix, name, value):
        key=f"{prefix}:{name}"
        return f"<{key}>{value}</{key}>"
    def b(name,value): return field("basic",name,value)
    def a(name,value): return field("agg",name,value)
    def c(name,value): return field("common",name,value)
    def f(name,value): return field("efb",name,value)
    def pointer(builder,kind,identifier): return builder(kind,b("ID",identifier))
    def org(ref,name,country,key):
        return a("Organization",a("Company",pointer(c,"PartyIdentification",ref)
                                 +c("PartyName",b("Name",name))
                                 +c("PostalAddress",c("Country",b("IdentificationCode",country)))
                                 +c("PartyLegalEntity",b("CompanyID",key))))
    project=c("ProcurementProject",b("Name","fixture "+BRAND))
    result=a("NoticeResult",a("LotResult",b("TenderResultCode","selec-w")
                               +pointer(a,"TenderLot","LOT-0000")+pointer(a,"LotTender","TEN-0001")
                               +pointer(a,"SettledContract","CON-0001"))
             +a("LotTender",b("ID","TEN-0001")+pointer(a,"TenderLot","LOT-0000")
                +pointer(a,"TenderingParty","TPA-0001"))
             +a("SettledContract",b("ID","CON-0001")+b("IssueDate","2026-02-19+02:00")
                +pointer(a,"LotTender","TEN-0001"))
             +a("TenderingParty",b("ID","TPA-0001")+pointer(a,"Tenderer","ORG-0004")))
    publication=a("Publication",f("NoticePublicationID","00"+NOTICE)+f("PublicationDate","2026-02-26+01:00"))
    ext=field("ext","UBLExtensions",field("ext","UBLExtension",field("ext","ExtensionContent",field("forms","EformsExtension",
        result+a("Organizations",org("ORG-0001",BUYER,"EST","buyer-fixture")+org("ORG-0004","Triolab Oy","FIN","06297060"))+publication))))
    return (start+ext+b("NoticeTypeCode","can-standard")+b("ID","35df1711-b458-4f2c-98b6-c612ffa09457")
            +b("IssueDate","2026-02-25+02:00")+c("ContractingParty",c("Party",pointer(c,"PartyIdentification","ORG-0001")))
            +project+c("ProcurementProjectLot",b("ID","LOT-0000")+project)
            +c("TenderResult",b("AwardDate","2000-01-01+02:00"))+"</ubl:ContractAwardNotice>")


def holding_fixture():
    return "Note 19 Non-current finanical assets\fIndirect ownership\nleft 100% Triolab Oy 100% right\nleft 100% Triolab AB 100% right\nleft 100% Triolab (Baltics) Oy 100% right\nANNUAL REPORT 2025 128\n\f"


def listing_fixture():
    return (
        '<title>STA Compact Max -hyytymisanalysaattori | Triolab Oy</title><h1>STA Compact Max -hyytymisanalysaattori</h1>'
        '<p>Stagon</p><meta property="article:published_time" content="2021-11-02T00:00:00+00:00">'
        '<meta property="article:modified_time" content="2026-11-17T00:00:00+00:00">',
        '<title>Coagulation analysis | Triolab Oy</title><h1>Coagulation analysis</h1><p>STA Compact Max</p>',
        '<title>Legal and privacy statement | Triolab Oy</title><h1>Legal and privacy statement</h1>'
        '<h2>DATA CONTROLLER</h2><p>Triolab Oy</p><p>Business ID: 0629706-0</p>',
    )


class ReplayTests(unittest.TestCase):
    def test_award_walks_linked_ids_not_a_name_search(self):
        row=ted_notice(ted_fixture().encode(),BUSINESS_ID)
        self.assertEqual(row["winnerIdAsShown"],"06297060")
        self.assertEqual(row["awardSubjectEquipmentAsShown"],BRAND)
        self.assertEqual(row["winnerOrganizationPointer"],"ORG-0004")
        self.assertIsNone(row["contractScopedWinnerDecisionDate"])
        self.assertTrue(row["legacyTopLevelAwardDateExcluded"])
        self.assertNotIn("buyer-fixture",str(row))

    def test_fails_closed_if_any_award_pointer_or_entity_is_wrong(self):
        fixture=ted_fixture()
        for current, altered in [
            ("selec-w","no-w"),("TEN-0001","TEN-0002"),("TPA-0001","TPA-0004"),("CON-0001","CON-0009"),
            ("ORG-0004","ORG-0002"),("06297060","06297068"),("Triolab Oy","Triolab (Baltics) Oy"),
            (BRAND,"STA R Max 3"),("2026-02-19+02:00","2026-02-25+02:00"),
        ]:
            with self.subTest(altered=altered),self.assertRaises(ValueError):
                ted_notice(fixture.replace(current,altered,1).encode(),BUSINESS_ID)
        with self.assertRaises(ValueError): ted_notice(fixture.encode(),"0629706-8")

    def test_listing_metadata_is_not_role_date(self):
        fixture=listing_fixture()
        self.assertIsNone(seller_listing(*fixture)["datedCommercialRoleFromListing"])
        with self.assertRaises(ValueError): seller_listing(fixture[0].replace("Compact Max","Compact Max 3"),*fixture[1:])
        with self.assertRaises(ValueError): seller_listing(*fixture[:2],fixture[2].replace("0629706-0","0629706-8"))

    def test_exact_report_name_and_period_but_no_interval(self):
        fixture=holding_fixture()
        self.assertIsNone(ownership(fixture)["ownershipIntervalVerified"])
        for altered in (fixture.replace("Triolab Oy","Triolab AB"),fixture.replace("2025","2026"),
                        fixture.replace("Triolab Oy 100%","Triolab Oy 90%")):
            with self.assertRaises(ValueError): ownership(altered)

    def test_changed_capture_bytes_fail(self):
        with TemporaryDirectory() as work:
            file=Path(work,"fixture")
            file.write_bytes(b"good")
            p={"bytes":4,"sha256":hashlib.sha256(b"good").hexdigest()}
            verify(file,p)
            file.write_bytes(b"poor")
            with self.assertRaises(ValueError): verify(file,p)


if __name__=="__main__":
    unittest.main()
