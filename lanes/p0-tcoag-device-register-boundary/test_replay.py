import json
import unittest

from replay import HERE, project, read_pinned


class TcoagRegisterBoundary(unittest.TestCase):
    def test_pinned_receipt_replays_exactly(self):
        sources, pins = read_pinned()
        expected = json.loads((HERE / "receipt.json").read_bytes())
        self.assertEqual({**project(sources), "reviewedSourcePins": pins}, expected)

    def test_two_name_leads_are_not_two_product_matches(self):
        sources, _ = read_pinned()
        observed = project(sources)
        self.assertEqual(observed["coverage"], {
            "usExactDiPublicKeyPairs": 4, "caExactLicenceDevicePairs": 2,
            "boundedCrossSourcePairsCompared": 8, "nameOnlyLeadsHeld": 2,
            "otherPairsWithoutLink": 6, "sharedProductKeysVerified": 0,
            "verifiedRefCrosswalks": 0, "usExplicitNullCatalogueFields": 4,
            "unlinkedUsPairs": 4, "unlinkedCaPairs": 2, "newRuntimeRows": 0,
        })
        self.assertEqual({(x["usPrimaryDi"], x["caLicenceDeviceKey"]) for x in observed["nameOnlyLeads"]}, {
            ("05391521421029", "63771/240324"), ("05391521421081", "82155/531221"),
        })
        self.assertEqual(set(observed["ca"]["records"][0]), {
            "licenceDeviceKey", "deviceAddedDate", "deviceRemovalDateAsRecorded", "parentLicenceFirstIssueDate"
        })
        self.assertEqual(observed["us"]["asFiledRole"], "reported labeler")
        self.assertEqual(observed["ca"]["asFiledRole"], "company on parent licence")

    def test_missing_or_model_as_ref_drift_fails_closed(self):
        for overwrite in (False, True):
            sources, _ = read_pinned()
            identity = sources["us_destiny"]["identity"]
            if overwrite:
                identity["catalogNumber"] = identity["versionModelNumber"]
            else:
                del identity["catalogNumber"]
            with self.subTest(overwrite=overwrite), self.assertRaisesRegex(ValueError, "catalogue field"):
                project(sources)

    def test_same_title_wrong_licence_parent_or_claimed_shared_id_fails_closed(self):
        for deviation, pattern in (
                ("device", "MDALL pair"), ("parent", "filed parent"), ("claimed", "crosswalk")):
            sources, _ = read_pinned()
            candidate = next(x for x in sources["ca_equipment"]["equipment"] if x["filedCompanyId"] == 131868)
            if deviation == "device":
                candidate["device"]["device_id"] = 999999
            elif deviation == "parent":
                candidate["licence"]["company_id"] = 103099
            else:
                candidate["device"]["primaryDi"] = "05391521421029"
            with self.subTest(deviation=deviation), self.assertRaisesRegex(ValueError, pattern):
                project(sources)

    def test_duplicate_us_public_key_and_peer_irish_id_do_not_resolve(self):
        sources, _ = read_pinned()
        sources["us_destiny"]["identity"]["publicDeviceRecordKey"] = (
            sources["us_equipment"]["records"][0]["identity"]["publicDeviceRecordKey"]
        )
        with self.assertRaisesRegex(ValueError, "duplicate"):
            project(sources)
        sources, _ = read_pinned()
        sources["ie_identity"]["projection"]["openCompanyRecord"]["companyNumberAsShown"] = "000000"
        with self.assertRaisesRegex(ValueError, "Irish registration"):
            project(sources)


if __name__ == "__main__":
    unittest.main()
