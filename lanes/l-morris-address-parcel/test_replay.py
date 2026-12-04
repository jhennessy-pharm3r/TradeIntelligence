from copy import deepcopy
import unittest

from replay import project, verify


def address(label, ordinal=13750, **kwargs):
    row = dict(FULLADDR=label, COUNTRY="US", STATE="NJ", INC_MUNI="882206",
               POST_COMM="PARSIPPANY", POST_CODE="07054", AddressID="372960",
               SUBTYPE="1210", PRIMARYPT="Y", STATUS="A", PLACEMENT="Unknown",
               EditDate="20160415", EFFECTIVE="", EXPIRE="", record=ordinal)
    row.update(kwargs)
    return row


def parcel(number, lot, ordinal, **kwargs):
    row = dict(PropLoc=f"{number} CENTURY DR", MuniID="1429", Block="202", Lot=lot,
               PAMS_PIN=f"1429_202_{lot}", record=ordinal)
    row.update(kwargs)
    return row


class HoldGate(unittest.TestCase):
    def setUp(self):
        self.addresses = [
            address("5 Century Drive", longitude=12.34, editor="withheld"),
            address("4 Century Drive"), address("6 Century Drive"),
            address("5 Century Court", INC_MUNI="882207", POST_COMM="MONTVILLE", POST_CODE="07045"),
        ]
        self.parcels = [parcel(4, "1.2", 133935), parcel(5, "1.6", 133934, OWNER="withheld"),
                        parcel(6, "1.4", 133937)]

    def test_placement_unknown_and_privacy(self):
        result = project("address", self.addresses)
        self.assertEqual(result["address_id"], "372960")
        self.assertEqual(result["placement_as_reported"], "Unknown")
        self.assertEqual(result["record_edited"], "2016-04-15")
        self.assertFalse(result["site_coordinates_qualified"])
        self.assertFalse(result["hazard_link_executed"])
        self.assertNotIn("longitude", result)
        self.assertNotIn("editor", result)

    def test_duplicate_postcode_drift_and_placement_change_fail_closed(self):
        for name, rows in (
            ("duplicate", [*self.addresses, self.addresses[0]]),
            ("same number wrong zip", [address("5 Century Drive", POST_CODE="07045"), *self.addresses[1:]]),
            ("changed placement", [address("5 Century Drive", PLACEMENT="Structure - Rooftop"),
                                   *self.addresses[1:]]),
            ("wrong ordinal", [address("5 Century Drive", 133934), *self.addresses[1:]]),
        ):
            with self.subTest(name=name), self.assertRaises(ValueError):
                project("address", rows)

    def test_parcel_is_exact_but_is_not_site_location(self):
        result = project("parcel", self.parcels)
        self.assertEqual(result["pams_pin"], "1429_202_1.6")
        self.assertEqual(result["rejected_controls"], 2)
        self.assertFalse(result["site_coordinates_qualified"])
        self.assertNotIn("OWNER", result)
        crossed = deepcopy(self.parcels)
        crossed[1].update(Lot="1.2", PAMS_PIN="1429_202_1.2")
        with self.assertRaises(ValueError):
            project("parcel", crossed)

    def test_wrong_zip_bytes_are_not_empty_evidence(self):
        with self.assertRaisesRegex(ValueError, "differs from reviewed vintage"):
            verify("address", b"<html>not a county ZIP</html>")


if __name__ == "__main__":
    unittest.main()
