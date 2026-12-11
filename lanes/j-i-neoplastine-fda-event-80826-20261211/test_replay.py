import json
from pathlib import Path
import unittest
from replay import split_lots

data=json.loads(Path(__file__).with_name("receipt.json").read_text())

class TwoRecordTests(unittest.TestCase):
    def test_one_index_event_two_product_records(self):
        self.assertEqual((data["event"],data["officialEventRowCount"]),("80826",2))
        a,b=(data["recordsByRef"][i] for i in ("00666","00667"))
        self.assertEqual((a["record"],a["di"],a["quantityInCommerceKits"]),("Z-2994-2018","03607450006667",5))
        self.assertEqual((b["record"],b["di"],b["quantityInCommerceKits"]),("Z-2993-2018","03607450006674",24043))
        self.assertFalse(a["lots"].keys() & b["lots"].keys())
        self.assertTrue(data["boundary"]["quantityNotSummedOrCrossAttached"])

    def test_posting_and_enforcement_report_dates_stay_distinct(self):
        for record in data["recordsByRef"].values():
            self.assertEqual(record["eventIndexPostingDate"],"2018-09-07")
            self.assertEqual(record["openFdaEnforcementReportDate"],"2018-09-19")
        self.assertTrue(data["boundary"]["canadaNoticeOnlyNamesRef00667"])

    def test_record_cannot_borrow_sibling_codes(self):
        x={"code_info":"251426 2018-11-30 (01)03607450006667(11)161130(17)181130(10)251426(241)00666"}
        self.assertEqual(split_lots(x,"00666","03607450006667"),{"251426":"2018-11-30"})
        with self.assertRaises(AssertionError):split_lots(x,"00667","03607450006674")
        self.assertEqual(data["exactWorldwidePairsByRef"],{"00666":2,"00667":13})

if __name__=="__main__":unittest.main()
