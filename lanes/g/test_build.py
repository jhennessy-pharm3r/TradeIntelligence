import copy
import csv
import io
import json
from pathlib import Path
import unittest
import zipfile

from build import REQUIRED, scan_archive, source_date

BASE = Path(__file__).parent

class Tests(unittest.TestCase):
    def test_snapshot(self):
        release = json.loads((BASE / "release.json").read_text())
        detail = release["shipment_details"]
        self.assertEqual(detail["totals"]["inventory_periods"], 130)
        self.assertEqual(detail["totals"]["receipt_periods"], 67)
        self.assertEqual(detail["totals"]["whole_zip_hash_receipts"], 66)
        self.assertEqual(detail["totals"]["source_rows_scanned_upstream"], 248068055)
        self.assertEqual(detail["totals"]["published_line_observations"], 0)
        self.assertEqual(len({x["period"] for x in detail["periods"]}), 130)
        self.assertEqual(sum(x["source_rows_scanned"] is None for x in detail["periods"]), 63)
        self.assertNotIn("confirmed_manufacturer_fei", json.dumps(detail))
        result = release["import_refusals"]
        self.assertEqual(result["totals"], {"scanned":393113,"accepted":393113,"rejected":0,"deduplicated":0,"matched":2})
        self.assertEqual({x["period"] for x in result["archives"] if x["counts"] is None}, {"2014-2018","2019-2023"})
        self.assertIsNone(result["rate"])
        self.assertIsNone(result["denominator"])
        self.assertEqual(len(release["trade_observations"]), 2)
        self.assertEqual({x["date"] for x in release["trade_observations"]}, {"2012-07-13","2026-04-21"})
        self.assertNotIn("entry_number", json.dumps(release["trade_observations"]))

    def test_date_and_source_identity(self):
        self.assertEqual(source_date("3-Feb-24"), "2024-02-03")
        with self.assertRaises(ValueError):
            source_date("31-Feb-24")
        matching = dict(zip(REQUIRED, ("3003565434","Diagnostica Stago - Taverny Site","FR","81GGN",
                                      "13-Jul-12","000-X","1","1","")))
        name_only = {**matching, "MFG_FIRM_FEI_NUM":"unverified", "ENTRY_NUM":"000-Y"}
        fei_only = {**matching, "LGL_NAME":"other", "ENTRY_NUM":"000-Z"}
        invalid = {**matching, "REFUSAL_DATE":"31-Feb-12"}
        out=io.StringIO(newline="")
        writer=csv.DictWriter(out, fieldnames=REQUIRED)
        writer.writeheader()
        writer.writerows([matching,copy.copy(matching),name_only,fei_only,invalid])
        zipped=io.BytesIO()
        with zipfile.ZipFile(zipped,"w") as z:
            z.writestr("REFUSAL_ENTRY_2011_2013.csv",out.getvalue())
        a, observations=scan_archive("2011-2013",zipped.getvalue())
        self.assertEqual(a["counts"],{"scanned":5,"accepted":3,"rejected":1,"deduplicated":1,"matched":1})
        self.assertEqual(observations[0]["reported_manufacturer_fei"],"3003565434")
        self.assertEqual(observations[0]["observation_kind"],"fda_refusal_line")

if __name__ == "__main__":
    unittest.main()
