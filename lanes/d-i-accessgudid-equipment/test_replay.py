import copy
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import RECEIPT, ensure_pair, exact_bytes, identity_only, legacy_candidate, replay, strictly_decode


class ReplayTests(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads(RECEIPT.read_text())
        self.record = self.receipt["records"][0]["identity"]
        r = self.record
        # Minimal checked fields plus sentinels: not a regulator original.
        self.payload = {"gudid": {"device": {
            "publicDeviceRecordKey": r["publicDeviceRecordKey"],
            "brandName": r["brand"], "companyName": r["reportedLabeler"],
            "versionModelNumber": r["versionModelNumber"], "catalogNumber": r["catalogNumber"],
            "deviceRecordStatus": "Published",
            "devicePublishDate": r["devicePublishDate"] + "T00:00:00.000Z",
            "publicVersionDate": r["publicVersionDate"] + "T00:00:00.000Z",
            "publicVersionNumber": r["publicVersionNumber"],
            "identifiers": {"identifier": [
                {"deviceId": r["primaryDi"], "deviceIdType": "Primary", "deviceIdIssuingAgency": "GS1"},
                {"deviceId": "PackageOnly", "deviceIdType": "Package", "deviceIdIssuingAgency": "GS1"},
            ]},
            "downloadedExcludedField": "sentinel",
        }}}

    def test_allowlist_omits_nonidentity_and_secondary_ids(self):
        self.assertEqual(identity_only(self.payload), self.record)

    def test_duplicate_primary_and_string_loss_fail(self):
        ids = self.payload["gudid"]["device"]["identifiers"]["identifier"]
        ids.append(copy.deepcopy(ids[0]))
        with self.assertRaisesRegex(ValueError, "one primary"):
            identity_only(self.payload)
        ids.pop()
        ids[1]["deviceId"] = ids[0]["deviceId"]
        with self.assertRaisesRegex(ValueError, "uniqueness"):
            identity_only(self.payload)
        ids[1]["deviceId"] = "PackageOnly"
        ids[0]["deviceId"] = ids[0]["deviceId"][1:]
        with self.assertRaisesRegex(ValueError, "width"):
            identity_only(self.payload)

    def test_selector_conflict_and_ref_zero_drift_fail(self):
        for field, changed in (
            ("catalogNumber", "0"), ("catalogNumber", "0058990"), ("catalogNumber", "58990"),
            ("versionModelNumber", "058990"), ("companyName", "Other Labeler"),
            ("publicVersionDate", "2024-01-23T00:00:00.000Z"),
            ("publicDeviceRecordKey", "d6ff690a-4515-4d03-93c8-3e084dcccd9f"),
        ):
            with self.subTest(field=field, changed=changed):
                changed_payload = copy.deepcopy(self.payload)
                changed_payload["gudid"]["device"][field] = changed
                with self.assertRaises(ValueError):
                    ensure_pair(self.payload, changed_payload, self.record)
                with self.assertRaises(ValueError):
                    ensure_pair(changed_payload, changed_payload, self.record)

    def test_catalogue_field_required_even_when_null(self):
        d = self.payload["gudid"]["device"]
        del d["catalogNumber"]
        with self.assertRaises(KeyError):
            identity_only(self.payload)
        d["catalogNumber"] = 0
        with self.assertRaisesRegex(ValueError, "explicit null nor an exact string"):
            identity_only(self.payload)

    def test_bad_dates_version_or_published_field_fail(self):
        d = self.payload["gudid"]["device"]
        for key, value in (
            ("devicePublishDate", "2016-09-31T00:00:00.000Z"),
            ("publicVersionDate", "2016-09-14T00:00:00.000Z"),
            ("publicVersionDate", "2024-01-22"),
            ("publicVersionNumber", True),
            ("deviceRecordStatus", "Changed"),
        ):
            with self.subTest(key=key, value=value):
                old = d[key]
                d[key] = value
                with self.assertRaises(ValueError):
                    identity_only(self.payload)
                d[key] = old

    def test_legacy_keys_are_not_a_model_catalogue_or_date_authority(self):
        r = self.record
        old = {
            "device_identifier": r["primaryDi"], "public_device_record_key": r["publicDeviceRecordKey"],
            "brand_name": r["brand"], "company_name": r["reportedLabeler"],
            "version_model_number": None, "device_publish_date": None, "catalog_number": None,
        }
        legacy_candidate([old], 1, r)
        with self.assertRaisesRegex(ValueError, "duplicate upstream"):
            legacy_candidate([old, old], 1, r)
        with self.assertRaisesRegex(ValueError, "identity differs"):
            legacy_candidate([{**old, "brand_name": "Other label"}], 1, r)
        with self.assertRaisesRegex(ValueError, "legacy null"):
            legacy_candidate([{**old, "catalog_number": "0058990"}], 1, r)
        with self.assertRaisesRegex(ValueError, "legacy null"):
            legacy_candidate([{k: v for k, v in old.items() if k != "catalog_number"}], 1, r)

    def test_raw_drift_and_duplicate_json_fail(self):
        with TemporaryDirectory() as temp:
            f = Path(temp) / "sample.json"
            raw = b'{"a":1}'
            pin = {"bytes": len(raw), "sha256": sha256(raw).hexdigest()}
            f.write_bytes(raw)
            self.assertEqual(exact_bytes(f, pin), {"a": 1})
            f.write_bytes(b'{"a":2}')
            with self.assertRaisesRegex(ValueError, "fingerprints"):
                exact_bytes(f, pin)
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            strictly_decode(b'{"a":1,"a":2}')
        with self.assertRaisesRegex(ValueError, "non-JSON"):
            strictly_decode(b'{"a":NaN}')

    def test_unpinned_discovery_fails_before_official_read(self):
        with self.assertRaisesRegex(ValueError, "candidate-index SHA-256"):
            replay(self.receipt, b'{}', Path("."))


if __name__ == "__main__":
    unittest.main()
