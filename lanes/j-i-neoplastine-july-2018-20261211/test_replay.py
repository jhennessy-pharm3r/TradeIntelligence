import json
from pathlib import Path
import unittest
from replay import compare

receipt=json.loads(Path(__file__).with_name("receipt.json").read_text())

class ScopeTests(unittest.TestCase):
    def test_canadian_heading_count_is_not_record_or_quantity_count(self):
        ca=receipt["canada"]
        self.assertEqual((ca["notice"],ca["headingRowsWithSameRef"],ca["ref"]),("RA-67412",5,"00667"))
        self.assertIsNone(ca["reportedCanadaQuantity"])
        self.assertFalse(ca["additionalListedLotsDisclosed"])

    def test_worldwide_counts_are_same_appendix_not_two_market_counts(self):
        n=receipt["manufacturerNotice"]
        self.assertEqual(n["worldwideCounts"],{"00666":5,"00667":39})
        self.assertTrue(n["sameAppendixAcrossHosts"])
        self.assertIsNone(n["templateExactLetterDate"])

    def test_exact_qualifier_not_removed_and_ca_not_promoted_as_us(self):
        u=receipt["us"]
        world={k:"2019-01-01" for k in u["exactLots"]}
        country=dict(world,**{"251231":"2018-10-31"})
        world.update({"251231(RX)":"2018-10-31","252450":"2019-06-30"})
        self.assertEqual(compare(world,country)["exactLotAndExpiryMatches"],13)
        self.assertEqual(u["qualifiedLotHeld"],["251231","251231(RX)"])
        self.assertNotIn(receipt["canada"]["narrativeLot"],u["exactLots"])
        with self.assertRaises(AssertionError):
            compare(world,dict(country,**{"252450":"2019-06-30"}))
        self.assertEqual(u["recordQuantityInCommerceKits"],24043)
        self.assertFalse(receipt["limitations"]["shipmentEvidenceAdmitted"])

if __name__=="__main__":
    unittest.main()
