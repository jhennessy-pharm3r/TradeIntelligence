import json
import tempfile
import unittest
from pathlib import Path

from replay import name_candidate, screen, shared_street


class PointScreenTests(unittest.TestCase):
    def setUp(self):
        self.fda = {"address_line_1": "4020 Stirrup Creek Drive",
                    "address_line_2": "Suite 105", "state_as_filed": "NC",
                    "locality_as_filed": "Durham", "zip_as_filed": "27703"}
        self.fr = {"LOCATION_ADDRESS": "4020 STIRRUP CREEK DR",
                   "SUPPLEMENTAL_LOCATION": "Ste. 105", "STATE_CODE": "NC",
                   "CITY_NAME": "DURHAM", "POSTAL_CODE": "27703"}

    def test_punctuation_normalization_not_name_fragment(self):
        self.assertTrue(name_candidate("Diagnostica-Stago, Inc.", "DIAGNOSTICA STAGO"))
        self.assertTrue(name_candidate("DSRV, INC.", "DSRV"))
        self.assertFalse(name_candidate("Oldsrv", "DSRV"))
        self.assertFalse(name_candidate("NONHEMOSONICS", "HEMOSONICS"))

    def test_unit_can_inline_or_be_separate(self):
        self.assertEqual(shared_street(self.fda, self.fr), "same_printed_address_tokens")
        self.fr["LOCATION_ADDRESS"] += " STE 105"
        self.fr["SUPPLEMENTAL_LOCATION"] = ""
        self.assertEqual(shared_street(self.fda, self.fr), "same_printed_address_tokens")

    def test_wrong_unit_and_postal_code_not_exact(self):
        for change in ({"SUPPLEMENTAL_LOCATION": ""}, {"SUPPLEMENTAL_LOCATION": "Suite 109"},
                       {"POSTAL_CODE": "27709"}, {"CITY_NAME": "RTP"}):
            self.assertEqual(shared_street(self.fda, dict(self.fr, **change)),
                             "different_or_incomplete_locality_postal_or_suite")

    def test_wrong_house_street_and_state_not_candidates(self):
        for change in ({"LOCATION_ADDRESS": "4021 Stirrup Creek Drive"},
                       {"LOCATION_ADDRESS": "4020 Stirrup Creek Court"},
                       {"STATE_CODE": "NJ"}):
            self.assertIsNone(shared_street(self.fda, dict(self.fr, **change)))

    def test_modified_fda_input_rejected_before_archive_scan(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            (p / "bad").write_text("{}")
            with self.assertRaisesRegex(ValueError, "exact FDA"):
                screen(p / "bad", p)

    def test_receipt_never_exposes_coordinates_or_promotes_address(self):
        receipt = json.loads(Path(__file__).with_name("point-screen.json").read_text())
        self.assertEqual(receipt["verified_coordinates"], 0)
        self.assertEqual(receipt["hazard_joins"], 0)
        out = receipt["fda_address_candidates"]
        self.assertEqual({k: len(v["shared_street_candidates"]) for k, v in out.items()},
                         {"2245451": 2, "3004737529": 1, "3014240198": 4})
        for entry in out.values():
            self.assertFalse(entry["primary_name_candidates"])
            self.assertFalse(entry["alternate_name_candidates"])
            for hit in entry["shared_street_candidates"]:
                self.assertEqual(set(hit), {"data_record", "address_screen",
                                           "method_as_reported", "accuracy_value_as_reported"})


if __name__ == "__main__":
    unittest.main()
