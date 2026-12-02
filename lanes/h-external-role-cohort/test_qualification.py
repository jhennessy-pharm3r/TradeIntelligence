import json
import unittest
from qualify import HERE, eligible, pinned_sources
from gleif_replay import CHILD, DIRECT, ULTIMATE, project_edge


class QualificationTest(unittest.TestCase):
    def test_exact_cohort_remains_held_with_no_claim_of_absence(self):
        receipt = json.loads((HERE/"qualification-receipt.json").read_text())
        self.assertEqual(6, receipt["reviewedLeadCount"])
        self.assertEqual(0, receipt["admittedTradingPartnerCount"])
        self.assertEqual(6, len({lead["id"] for lead in receipt["leads"]}))
        for row in receipt["leads"]:
            self.assertTrue(row["roleReceipts"] and row["nextProof"] and row["sourceScopedIds"])
            self.assertFalse(eligible(row))
        self.assertEqual(7, len(pinned_sources()))

    def test_missing_any_independent_gate_prevents_admission(self):
        baseline = {"roleStatus":"verified-exact-stago-commercial-role",
                    "identityStatus":"verified-at-role-grain",
                    "ownershipStatus":"affirmative-external-on-role-date",
                    "reuseStatus":"released-factual-fields-cleared"}
        self.assertTrue(eligible(baseline))
        for k in baseline:
            self.assertFalse(eligible({**baseline,k:"held"}))

    def test_same_name_is_not_identity_and_evidence_country_is_separate(self):
        receipt = json.loads((HERE/"qualification-receipt.json").read_text())
        a,b=receipt["franceSameNameControl"]["records"]
        self.assertEqual(a["legalName"],b["legalName"])
        self.assertNotEqual(a["siren"],b["siren"])
        self.assertNotEqual(a["registeredSeatSiret"],b["registeredSeatSiret"])
        triolab = next(r for r in receipt["leads"] if r["id"]=="fi-triolab-oy")
        self.assertEqual("FI",triolab["leadJurisdiction"])
        self.assertEqual(["EE",None],triolab["roleEvidenceJurisdictions"])
        self.assertEqual("tender-contract-conclusion-not-stago-contract",triolab["dateType"])

    def test_gleif_substantive_status_and_registration_status_are_distinct(self):
        data = json.loads((HERE/"gleif-bounded-receipt.json").read_text())
        self.assertEqual("CC0 1.0",data["rights"])
        self.assertEqual(3,len(data["entities"]))
        self.assertEqual({DIRECT,ULTIMATE},{edge["parentLei"] for edge in data["relationships"]})
        for edge in data["relationships"]:
            self.assertEqual(CHILD,edge["childLei"])
            self.assertEqual("ACTIVE",edge["reportedRelationshipStatus"])
            self.assertEqual("LAPSED",edge["relationshipRegistrationStatus"])
            self.assertEqual("ENTITY_SUPPLIED_ONLY",edge["corroborationLevel"])
            periods={p["type"]:p for p in edge["periods"]}
            self.assertEqual("2017-12-31T00:00:00Z",periods["ACCOUNTING_PERIOD"]["endDate"])
            self.assertEqual("2019-01-07T00:00:00Z",periods["RELATIONSHIP_PERIOD"]["startDate"])
            self.assertIsNone(periods["RELATIONSHIP_PERIOD"]["endDate"])
        with self.assertRaisesRegex(ValueError,"direction changed"):
            project_edge({"attributes":{"relationship":{"startNode":{"id":DIRECT,"type":"LEI"},"endNode":{"id":CHILD,"type":"LEI"},"type":"IS_DIRECTLY_CONSOLIDATED_BY"},"registration":{}}},DIRECT,"IS_DIRECTLY_CONSOLIDATED_BY")


if __name__ == "__main__":
    unittest.main()
