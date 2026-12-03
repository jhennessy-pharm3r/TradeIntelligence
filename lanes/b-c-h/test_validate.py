import copy
import json
import unittest
from validate import PATH, validate

class PublicationValidation(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(PATH.read_text())

    def check_error(self, term):
        self.assertTrue(any(term in err for err in validate(self.data)), validate(self.data))

    def test_valid_pilot(self):
        self.assertEqual(validate(self.data), [])

    def test_unverified_source_rejected(self):
        self.data["source_documents"][0]["access"] = "user_seed"
        self.check_error("fails public only gate")

    def test_source_redirect_trick_rejected(self):
        self.data["source_documents"][0]["url"] = "https://www.stago.com@localhost/"
        self.check_error("unsupported source URL")

    def test_relationship_cross_organization_site_rejected(self):
        row = next(r for r in self.data["trading_relationships"] if r["id"] == "lemgo-makes-00801")
        row["facility_id"] = "parsippany-century"
        self.check_error("another organization's physical address")

    def test_leading_zeros_and_transaction_distinction(self):
        row = next(r for r in self.data["trading_relationships"] if r["id"] == "lemgo-makes-00801")
        self.assertEqual(row["product_reference"], "00801")
        row["product_reference"] = 801
        row["is_transaction_evidence"] = True
        self.check_error("exact five-digit strings")
        self.check_error("shipment assertion")

    def test_historical_address_not_a_site(self):
        row = next(r for r in self.data["address_observations"] if r["id"] == "parsippany-jefferson-1985")
        self.assertIsNone(row["facility_id"])
        self.assertEqual(row["source_record_id"], "K852848")
        self.assertFalse(any("jefferson" in r["id"] for r in self.data["facilities"]))

    def test_seed_only_lemgo_id_excluded(self):
        self.assertFalse(any(r["facility_id"] == "lemgo-lehbrinksweg" for r in self.data["facility_identifiers"]))
        self.assertTrue(any(r["value"] == "2245451" and r["facility_id"] == "parsippany-century"
                            for r in self.data["facility_identifiers"]))

    def test_expiry_and_filing_are_distinct(self):
        early = next(r for r in self.data["trading_relationships"] if r["id"] == "medigroup-authorization-2024")
        later = next(r for r in self.data["trading_relationships"] if r["id"] == "medigroup-00801-2026")
        self.assertEqual(early["valid_until"], "2025-12-31")
        self.assertIsNone(later["valid_from"])
        self.assertEqual(later["relationship_role"], "regulatory_submitter")

    def test_deduplication_and_date_checks(self):
        row = copy.deepcopy(self.data["organization_relationships"][0])
        row["valid_from"] = "2026-02-30"
        self.data["organization_relationships"].append(row)
        self.check_error("duplicate")
        self.check_error("invalid valid_from")

    def test_evidence_crosslink_rejected(self):
        self.data["organizations"][0]["evidence_ids"] = self.data["organizations"][1]["evidence_ids"]
        self.check_error("missing/misbound evidence")

if __name__ == "__main__":
    unittest.main()
