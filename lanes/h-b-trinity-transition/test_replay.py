import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, skipUnless

from replay import DIVESTITURE_NOTE, NOTE, POLICY, ROLE, build, index_dates, match_report, read_pin, sale_context

Q1 = f"{POLICY}. {ROLE}. {DIVESTITURE_NOTE}. 5. OTHER OPERATING INCOME. {NOTE}Transitional Services Agreement (TSA) with Diagnostica Stago. unrelated test fixture."
Q2 = f"{POLICY}. {ROLE}. {DIVESTITURE_NOTE}. 5. OTHER OPERATING INCOME. {NOTE}TSA. unrelated test fixture."
PURCHASE = ("PURCHASE AND SALE AGREEMENT dated March 10, 2010 PARTIES: Trinity Biotech Plc. "
            "AND Stago International S.A.S. 5.8 Transitional Services Agreement (a) The Parties have jointly "
            "prepared a draft of a transitional services agreement")
NOTICE = "Press Release dated May 5, 2010; reported it had closed its deal to dispose of its coagulation business to the Stago Group"

EARLY = ("For the fiscal year ended December 31, 2010. In May 2010, the Group sold its worldwide "
         "Coagulation business to Diagnostica Stago")


class ScopeTests(TestCase):
    def test_same_role_in_separate_reporting_contexts(self):
        a, b = match_report(Q1, 2011), match_report(Q2, 2012)
        self.assertEqual(a, b)
        self.assertEqual(a["providerAsReported"], "the Group")
        self.assertEqual(a["asReportedRecipient"], "Diagnostica Stago")
        self.assertNotIn("test fixture", json.dumps(a))

    def test_role_month_note_and_counterparty_controls(self):
        for wrong in [Q1.replace(POLICY, "wrong month"), Q1.replace(ROLE, "reverse role"),
                      Q1.replace("5. OTHER OPERATING INCOME", "Another note"),
                      Q1.replace(DIVESTITURE_NOTE, "Wrong divestiture"),
                      Q1.replace(NOTE, "Unrelated agreement")]:
            with self.subTest(control=wrong[:25]), self.assertRaises(ValueError):
                match_report(wrong, 2011)

    def test_purchase_draft_and_closing_scope_are_separate(self):
        result = sale_context(PURCHASE, NOTICE, EARLY)
        self.assertEqual(result["purchasePreambleStagoPartyAsPrinted"], "Stago International S.A.S.")
        self.assertEqual(result["transitionalAgreementInPurchaseAgreementSection5_8"], "draft referenced; not the signed TSA")
        self.assertNotEqual(result["later20fReportedDivestitureMonth"], result["announcedClosingOn"])
        self.assertNotEqual(result["earlier20fReportedSaleMonth"],result["later20fReportedDivestitureMonth"])
        self.assertIsNone(result["exactLegalClosingDate"])
        with self.assertRaises(ValueError):
            sale_context(PURCHASE, NOTICE, EARLY.replace("May 2010", "April 2010"))
        for a, n in [(PURCHASE.replace("draft", "signed"), NOTICE),
                     (PURCHASE.replace("Stago International S.A.S.", "Diagnostica Stago"), NOTICE),
                     (PURCHASE, NOTICE.replace("May 5", "May 6"))]:
            with self.assertRaises(ValueError):
                sale_context(a, n, EARLY)

    def test_filing_date_cannot_be_substituted_for_period(self):
        h='<title>0001193125-12-152885</title><div>Filing Date</div><div>2012-04-06</div><div>Period of Report</div><div>2011-12-31</div>'
        self.assertEqual(index_dates(h,2011,"0001193125-12-152885")["filedOn"],"2012-04-06")
        with self.assertRaises(ValueError):
            index_dates(h.replace("2012-04-06","2011-12-31"),2011,"0001193125-12-152885")

    def test_unreviewed_bytes_fail_closed(self):
        with TemporaryDirectory() as folder:
            temp=Path(folder)
            (temp/"2011.html").write_text(Q1)
            with self.assertRaisesRegex(ValueError,"Unreviewed original bytes"):
                read_pin(temp,"2011.html")

    @skipUnless(os.environ.get("TRINITY_SEC_ORIGINALS"),"exact originals not supplied")
    def test_full_replay_and_external_party_hold(self):
        got=build(Path(os.environ["TRINITY_SEC_ORIGINALS"]))
        self.assertEqual(got,json.loads(Path(__file__).with_name("receipt.json").read_text()))
        role=got["historicServiceRole"]
        self.assertIsNone(role["exactProviderContractingEntity"])
        self.assertIsNone(role["exactRecipientContractingEntity"])
        self.assertIsNone(role["exactTsaEffectiveDate"])
        self.assertIsNone(role["exactTsaEndDate"])
        self.assertFalse(role["externalPartnerAdmission"])
