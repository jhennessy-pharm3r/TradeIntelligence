import json
import unittest
from replay import HERE, PRINCIPAL, PROVIDER, ROCHE_NEGATIVE, TCOAG_NEGATIVE, validate_role


class ServiceCohortTest(unittest.TestCase):
    def test_exact_role_and_direction(self):
        header=f"Subauftragnehmer der Roche ({PRINCIPAL}) im Bereich Service"
        row=f"{PROVIDER} Customer Service Wartungen Installationen"
        validate_role(header,row)
        with self.assertRaisesRegex(ValueError,"principal"):
            validate_role(header.replace(PRINCIPAL,ROCHE_NEGATIVE),row)
        with self.assertRaisesRegex(ValueError,"provider"):
            validate_role(header,row.replace(PROVIDER,TCOAG_NEGATIVE))
        with self.assertRaisesRegex(ValueError,"principal"):
            validate_role(row,header)
        with self.assertRaisesRegex(ValueError,"role changed"):
            validate_role(header,row.replace("Installationen","unrelated"))

    def test_transport_and_signature_do_not_create_a_contract_date(self):
        receipt = json.loads((HERE/"receipt.json").read_text())
        role=receipt["roche"]["observedRole"]
        self.assertEqual("services-only",role["class"])
        self.assertEqual((PRINCIPAL,PROVIDER),(role["principal"],role["provider"]))
        self.assertNotEqual(role["pdfMetadataCreation"], role["metadataLastModified"])
        self.assertNotEqual(role["responseDate"], role["metadataLastModified"])
        for key in ("printedRowDate","agreementDate","contractStart","contractEnd"):
            self.assertIsNone(role[key])
        context=receipt["roche"]["datedOwnershipContext"]
        self.assertEqual("2026-03-18",context["statementSignature"])
        self.assertEqual("FY2025",context["reportPeriod"])
        self.assertEqual("not established for the service arrangement",context["dateCoveringExternalControl"])
        self.assertEqual(0,receipt["results"]["admittedExternalPartners"])

    def test_anchor_separate_court_date_and_entity(self):
        receipt=json.loads((HERE/"receipt.json").read_text())
        hnl=receipt["hnl"]
        self.assertEqual("2024-07-30",hnl["roleObservation"]["publicationDate"])
        self.assertIsNone(hnl["roleObservation"]["agreementDate"])
        self.assertEqual("2025-02-10",hnl["legalNameContext"]["filedOn"])
        self.assertEqual("Health Network Laboratories, LLC",hnl["legalNameContext"]["legalNameInThatProceeding"])
        self.assertNotEqual(hnl["legalNameContext"]["captionVariant"],hnl["legalNameContext"]["legalNameInThatProceeding"])
        self.assertEqual("not established",hnl["legalNameContext"]["sameEntityOrSuccessionAcrossBusinessSources"])

    def test_held_attempts_are_not_originals_and_controls_are_individually_keyed(self):
        receipt=json.loads((HERE/"receipt.json").read_text())
        self.assertEqual(8,len(receipt["sourceRecords"]))
        self.assertEqual({403,503},{s["observedHttpStatus"] for s in receipt["heldAccessObservations"]})
        self.assertTrue(all(not s["originalVerified"] for s in receipt["heldAccessObservations"]))
        self.assertEqual(2,len({x["registryKey"] for x in receipt["roche"]["negativeControls"]}))
        self.assertEqual("official-index-only-original-unavailable",receipt["roche"]["provider"]["registryLead"]["status"])


if __name__=="__main__":
    unittest.main()
