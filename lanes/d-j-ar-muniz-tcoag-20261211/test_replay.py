import json
from pathlib import Path
import unittest
from replay import amount_minor

R=json.loads(Path(__file__).with_name("receipt.json").read_text())

class MunizEvidence(unittest.TestCase):
    def test_four_distinct_tenders(self):
        self.assertEqual(len({r["tender"] for r in R["cases"]}),4)
        self.assertEqual([len(r["awardLineNumbers"]) for r in R["cases"]],[18,19,11,17])
    def test_repeat_summary_not_new_contract(self):
        summary=R["2025SameGazetteSummary"]
        self.assertTrue(summary["notASecondAward"])
        self.assertEqual(summary["comparedQuantityAndPriceLines"],17)
        self.assertEqual(summary["differingQuantityOrPriceLineNumbers"],[])
        self.assertEqual(summary["tender"],R["cases"][-1]["tender"])
        self.assertEqual(amount_minor(R["cases"][-1]["ARSReagentsAwardAsPrinted"]),20_352_534_800)
    def test_loans_do_not_count_unique_devices_or_imports(self):
        self.assertEqual([len(r["modelsAsNamed"]) for r in R["cases"]],[2,2,1,1])
        self.assertFalse(R["serialFound"])
        self.assertFalse(R["paymentDeliveryImportOrDevicePurchaseInferred"])
        self.assertFalse(R["registrationCheckedIndependently"])
