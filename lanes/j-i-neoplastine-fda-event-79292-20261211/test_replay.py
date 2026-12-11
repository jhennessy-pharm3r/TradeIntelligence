import json
from pathlib import Path
import unittest

RECEIPT=json.loads(Path(__file__).with_name("receipt.json").read_text())

class RecallSeparation(unittest.TestCase):
    def test_reference_and_lot_grain(self):
        self.assertEqual(set(RECEIPT["items"]),{"00374","00375","00605","00606"})
        self.assertEqual(sum(x["lotCount"] for x in RECEIPT["items"].values()),15)
        self.assertFalse(RECEIPT["exactRefOrLotOverlapWithJuly80826"])
        self.assertFalse(RECEIPT["shipmentEvidenceAdmitted"])
    def test_reported_volume_does_not_fill_missing_fields(self):
        self.assertEqual({k:v["reportedKits"] for k,v in RECEIPT["items"].items()},{"00374":1636,"00375":None,"00605":None,"00606":None})
    def test_literal_lot_suffixes_and_month_precision(self):
        lots={r["lot"]:r["expiry"] for r in RECEIPT["items"]["00606"]["lots"]}
        self.assertIn("250041RX",lots)
        self.assertIn("250246RU",lots)
        self.assertEqual(lots["251626"],{"printed":"20 19-01","month":"2019-01"})
    def test_source_dates_have_different_meaning(self):
        self.assertEqual((RECEIPT["start"],RECEIPT["sourceCreateZ1066"],RECEIPT["openFdaReport"]),("2017-10-25","2018-03-15","2018-03-21"))

if __name__=="__main__":
    unittest.main()
