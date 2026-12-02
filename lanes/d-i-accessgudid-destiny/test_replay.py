import copy
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import (BRAND, DI, EXPECTED, KEY, ORDINAL, ORIGINAL, build, exact_pair,
                    legacy_row, nonoverlap, tools)


def sample():
    return {"gudid": {"device": {
        "identifiers": {"identifier": [{"deviceIdType": "Primary", "deviceId": DI, "deviceIdIssuingAgency": "GS1"}]},
        "publicDeviceRecordKey": KEY, "brandName": BRAND, "companyName": "TCOAG IRELAND LIMITED",
        "versionModelNumber": "M01000", "catalogNumber": None, "deviceRecordStatus": "Published",
        "devicePublishDate": "2016-09-12T00:00:00.000Z", "publicVersionNumber": 4,
        "publicVersionDate": "2026-01-07T00:00:00.000Z", "outsideScope": "not retained",
    }}}


class ExactDestinyScope(unittest.TestCase):
    def test_projection_preserves_labeler_null_and_two_date_grains(self):
        found = exact_pair(sample(), sample())
        self.assertEqual(found, EXPECTED)
        self.assertEqual(found["reportedLabeler"], "TCOAG IRELAND LIMITED")
        self.assertIsNone(found["catalogNumber"])
        self.assertNotEqual(found["devicePublishDate"], found["publicVersionDate"])
        self.assertNotIn("outsideScope", found)
        self.assertNotIn("deviceRecordStatus", found)

    def test_never_admit_title_only_labeler_alias_or_reinterpreted_version(self):
        for field, value in (("publicDeviceRecordKey", "f" * 36), ("companyName", "Another Labeler"),
                             ("catalogNumber", "M01000"), ("versionModelNumber", "other"),
                             ("deviceRecordStatus", "Retired"), ("publicVersionNumber", "4"),
                             ("devicePublishDate", "2026-01-07T00:00:00.000Z")):
            with self.subTest(field=field):
                altered = sample()
                altered["gudid"]["device"][field] = value
                with self.assertRaises(ValueError):
                    exact_pair(sample(), altered)
        for change in ("missing null", "secondary DI", "duplicate DI"):
            with self.subTest(change=change):
                altered = sample()
                d = altered["gudid"]["device"]
                identifiers = d["identifiers"]["identifier"]
                if change == "missing null":
                    del d["catalogNumber"]
                elif change == "secondary DI":
                    identifiers[0]["deviceIdType"] = "Secondary"
                else:
                    identifiers.append(copy.deepcopy(identifiers[0]))
                with self.assertRaises((KeyError, ValueError)):
                    exact_pair(sample(), altered)

    def test_legacy_ordinal_has_no_legal_name_join(self):
        def row(n):
            return {"device_identifier": f"other-{n}", "public_device_record_key": f"key-{n}",
                    "company_name": "Ignore legacy company string", "brand_name": BRAND,
                    "version_model_number": None, "catalog_number": None, "device_publish_date": None}
        records = [row(n) for n in range(162)]
        records[ORDINAL - 1].update(device_identifier=DI, public_device_record_key=KEY)
        legacy_row(records)
        for field, value in (("device_identifier", DI), ("public_device_record_key", KEY)):
            with self.subTest(field=field):
                bad = copy.deepcopy(records)
                bad[0][field] = value
                with self.assertRaises(ValueError):
                    legacy_row(bad)
        for field in ("primaryDi", "publicDeviceRecordKey"):
            identities = [{"identity":{"primaryDi": f"other-{n}", "publicDeviceRecordKey": f"key-{n}"}} for n in range(7)]
            nonoverlap([{"records": identities}])
            identities[-1]["identity"][field] = EXPECTED[field]
            with self.assertRaises(ValueError):
                nonoverlap([{"records": identities}])

    def test_wrong_bytes_or_wrong_index_fail_closed(self):
        with TemporaryDirectory() as folder:
            wrong = Path(folder) / "di.json"
            wrong.write_bytes(b" " * ORIGINAL["bytes"])
            with self.assertRaisesRegex(ValueError, "fingerprints differ"):
                tools.exact_bytes(wrong, ORIGINAL)
            with self.assertRaisesRegex(ValueError, "wrong exact upstream Git object"):
                build(b'{"records":[]}', Path(folder))

    @unittest.skipUnless(os.getenv("GUDID_DESTINY_ORIGINALS") and os.getenv("GUDID_DESTINY_LEGACY"),
                         "exact originals and readonly legacy bytes not supplied")
    def test_original_replay_byte_identical(self):
        actual = build(Path(os.environ["GUDID_DESTINY_LEGACY"]).read_bytes(),
                       Path(os.environ["GUDID_DESTINY_ORIGINALS"]))
        raw = (json.dumps(actual, ensure_ascii=False, indent=2) + "\n").encode()
        self.assertEqual(raw, Path(__file__).with_name("receipt.json").read_bytes())
