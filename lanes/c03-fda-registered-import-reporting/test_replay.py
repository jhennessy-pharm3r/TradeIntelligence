import copy
from collections import defaultdict
import json
import os
from pathlib import Path
import unittest

from replay import (ADDITIONAL_FEIS, ANCHORS, ARCHIVES, HERE, accept_filed, accept_report,
                    pinned, reconcile_pair, replay)


def fixture():
    return {kind: defaultdict(dict) for kind in ("manufacturer_report", "importer_report")}


def mfr(file_id, producer="1", importer="2"):
    return {"KEY_VAL": file_id, "ESTABLISHMENT_REG_KEY": producer, "IMPORTER_REG_KEY": importer}


def imp(file_id, producer="1", importer="2"):
    return {"KEY_VAL": file_id, "MANUFACTURER_REG_KEY": producer, "REG_KEY": importer}


class Controls(unittest.TestCase):
    def test_companion_requires_same_manufacturer_and_importer_keys_plus_file_id(self):
        reports = fixture()
        scope = {("1", "2"), ("3", "2")}
        accept_report("manufacturer_report", mfr("18"), 2, scope, reports["manufacturer_report"])
        accept_report("importer_report", imp("18", producer="3"), 3, scope, reports["importer_report"])
        accept_report("importer_report", imp("18", importer="4"), 4, scope, reports["importer_report"])
        listings = defaultdict(dict, {"1": {"18": [10]}})
        result, witness = reconcile_pair(("1", "2"), reports, listings)
        self.assertEqual((result["manufacturerReportOnly"], result["bothReportingDirections"]), (1, 0))
        self.assertEqual(result["manufacturerReportOnlyWithExactManufacturerListing"], 1)
        self.assertIsNone(witness)
        result, witness = reconcile_pair(("3", "2"), reports, listings)
        self.assertEqual(result["importerReportOnly"], 1)
        self.assertEqual(result["importerReportOnlyWithExactManufacturerListing"], 0)
        self.assertIsNone(witness)

    def test_listing_requires_manufacturer_tuple_not_importer_or_same_file_elsewhere(self):
        reports = fixture()
        pair = ("1", "2")
        accept_report("manufacturer_report", mfr("23"), 2, {pair}, reports["manufacturer_report"])
        accept_report("importer_report", imp("23"), 3, {pair}, reports["importer_report"])
        listings = defaultdict(dict, {"2": {"23": [8]}, "3": {"23": [9]}})
        result, witness = reconcile_pair(pair, reports, listings)
        self.assertEqual((result["bothReportingDirections"], result["bothReportingDirectionsWithExactManufacturerListing"]),
                         (1, 0))
        self.assertEqual(result["noExactManufacturerListingForPairFileIds"], 1)
        self.assertIsNone(witness)
        listings["1"]["23"] = [22, 12]
        result, witness = reconcile_pair(pair, reports, listings)
        self.assertEqual(result["distinctPairFileIds"], 1)
        self.assertEqual(result["bothReportingDirectionsWithExactManufacturerListing"], 1)
        self.assertEqual(witness["exactManufacturerListingFirstRowIncludingHeader"], 12)

    def test_no_role_observation_through_squared_or_duplicated_rows(self):
        reports = fixture()
        pair = ("1", "2")
        with self.assertRaisesRegex(ValueError, "malformed"):
            accept_report("manufacturer_report", mfr("0023"), 2, {pair}, reports["manufacturer_report"])
        accept_report("manufacturer_report", mfr("23"), 2, {pair}, reports["manufacturer_report"])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            accept_report("manufacturer_report", mfr("23"), 3, {pair}, reports["manufacturer_report"])

    def test_filed_identity_exact_role_and_closed_negative(self):
        found,data = {},set()
        identity = {"111": {"fei": "11", "filedAddressCountry": "FR",
                            "registrationRowIncludingHeader": 3, "registrationKey": "111"}}
        source = {"REG_KEY": "111", "FEI_NUMBER": "11", "ISO_COUNTRY_CODE": "FR", "ADDRESS_TYPE_ID": "F"}
        accept_filed(source | {"ADDRESS_TYPE_ID": "U"}, 2, identity, found, data)
        self.assertEqual(data, {2})
        self.assertFalse(found)
        with self.assertRaisesRegex(ValueError, "identity conflict"):
            accept_filed(source | {"REG_KEY": "222"}, 3, identity, found, data)
        with self.assertRaisesRegex(ValueError, "facility-address identity differs"):
            accept_filed(source | {"ISO_COUNTRY_CODE": "US"}, 3, identity, found, data)
        accept_filed(source, 3, identity, found, data)
        self.assertEqual(found, identity)
        with self.assertRaisesRegex(ValueError, "facility-address identity differs"):
            accept_filed(source, 3, identity, found, data)

    def test_wrong_original_fails_before_parsing(self):
        _, size, digest, _ = ARCHIVES["registration"]
        with self.assertRaisesRegex(ValueError, "Changed evidence bytes"):
            pinned(b" " * size, size, digest, "registration")


@unittest.skipUnless(os.getenv("C03_DECLARED_ORIGINALS"), "Set C03_DECLARED_ORIGINALS to pinned original inputs")
class Originals(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = Path(os.environ["C03_DECLARED_ORIGINALS"])
        cls.anchors = {name: json.loads(pinned((HERE.parent / path).read_bytes(), size, digest, name))
                       for name, (path, size, digest) in ANCHORS.items()}
        cls.discovery = (cls.directory / "discovery.json").read_bytes()
        cls.result = replay(cls.directory, cls.discovery, cls.anchors)

    def test_exact_independent_public_original_replay(self):
        self.assertEqual(self.result, json.loads((HERE / "receipt.json").read_text()))
        counts = self.result["additionalTotalsAtPairFileGrain"]
        self.assertEqual([counts[k] for k in (
            "manufacturerReportRows", "importerReportRows", "distinctPairFileIds", "bothReportingDirections",
            "manufacturerReportOnly", "importerReportOnly", "noExactManufacturerListingForPairFileIds")],
            [145, 136, 191, 90, 55, 46, 45])
        self.assertEqual([counts[k] for k in (
            "bothReportingDirectionsWithExactManufacturerListing",
            "manufacturerReportOnlyWithExactManufacturerListing",
            "importerReportOnlyWithExactManufacturerListing")], [90, 55, 1])

    def test_prior_control_not_counted_and_no_archive_coverage_admission(self):
        self.assertTrue(self.result["priorPositiveControl"]["bothExactReportLocatorsReproduced"])
        self.assertTrue(self.result["priorPositiveControl"]["notInAdditionalTotals"])
        actual = {row["manufacturerAsFiled"]["fei"] for row in self.result["additionalPairs"]}
        self.assertEqual(actual, ADDITIONAL_FEIS)
        self.assertIsNone(self.result["independentShipmentDetailsRows"])
        self.assertIsNone(self.result["roleEffectiveDate"])
        self.assertEqual(self.result["originals"][0]["ambiguousWidthLocatorsExcluded"], [12837])
        self.assertEqual(self.result["originals"][0]["trailingEmptyFieldLocatorsAligned"], [14343])

    def test_mismatched_old_control_locator_fails_without_admitting_rescue_row(self):
        wrong = copy.deepcopy(self.anchors)
        wrong["prior"]["observation"]["reports"][0]["logical_record_including_header"] += 1
        with self.assertRaisesRegex(ValueError, "positive control did not reproduce"):
            replay(self.directory, self.discovery, wrong)


if __name__ == "__main__":
    unittest.main()
