import json
import os
from pathlib import Path
import unittest

from replay import HEADER, annual, national, parse_records, replay


class CimTReplayTest(unittest.TestCase):
    def test_real_receipt_has_no_unselected_keys_and_separates_null_from_zero(self):
        d = json.loads(Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual(d["counts"], {"monthlyExpected": 96, "monthlyObserved": 95,
                         "monthlyUnknown": 1, "annualObserved": 7, "annualUnknown": 1})
        self.assertEqual({m["reportedOrigin"] for m in d["months"]}, {"DE", "FR"})
        self.assertEqual({m["productCode"] for m in d["months"]}, {"901811", "901812"})
        self.assertEqual(len({(m["month"], m["reportedOrigin"], m["productCode"]) for m in d["months"]}), 96)
        for m in d["months"]:
            self.assertEqual(set(m), {"month", "reportedOrigin", "productCode", "valueCad",
                                     "reportedClearanceRows", "status"})
            if m["valueCad"] is None:
                self.assertEqual(m["status"], "noSelectedSourceRow")
                self.assertIsNone(m["reportedClearanceRows"])
            else:
                self.assertGreater(m["valueCad"], 0)
                self.assertGreater(m["reportedClearanceRows"], 0)
        self.assertEqual(d["years"], annual(d["months"]))

    def fixture(self):
        header = [x.format(6) if i == 1 else x for i, x in enumerate(HEADER)]
        merely_available = [[f"2024{i:02d}", "000000", "XX", "ON", "", "2", "1", ""] for i in range(1, 13)]
        zero = ["202401", "901811", "FR", "ON", "", "0", "0", ""]
        return [header, *merely_available, zero]

    def test_explicit_zero_and_absent_month_are_distinct(self):
        cells, stat = parse_records(iter(self.fixture()), 2024, 6, {"ON"})
        self.assertEqual(stat["reportedZeroRows"], 1)
        result = [m for m in national(2024, cells) if m["reportedOrigin"] == "FR" and m["productCode"] == "901811"]
        self.assertEqual([m["valueCad"] for m in result], [0] + [None]*11)
        self.assertEqual(result[0]["status"], "observedSum")
        self.assertEqual(result[1]["status"], "noSelectedSourceRow")

    def test_invalid_grain_duplicate_row_or_missing_value_fails_closed(self):
        duplicate = self.fixture()
        duplicate.append(duplicate[-1])
        wrong_place = self.fixture()
        wrong_place[-1][3] = "ZZ"
        blank = self.fixture()
        blank[-1][5] = ""
        wrong_month = self.fixture()
        wrong_month[-1][0] = "202501"
        for rows in (duplicate, wrong_place, blank, wrong_month):
            with self.subTest(rows=rows[-1]), self.assertRaises(ValueError):
                parse_records(iter(rows), 2024, 6, {"ON"})

    @unittest.skipUnless(os.environ.get("CIMT_ORIGINALS"), "Set CIMT_ORIGINALS for exact raw archive replay")
    def test_two_archive_original_replay(self):
        artifact = Path(__file__).with_name("receipt.json")
        result = replay(Path(os.environ["CIMT_ORIGINALS"]))
        self.assertEqual(artifact.read_bytes(), (json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode())
