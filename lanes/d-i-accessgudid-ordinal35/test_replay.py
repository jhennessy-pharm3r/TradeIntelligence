"""Negative controls and optional replay of privately held original responses."""
from copy import deepcopy
import json
import os
from pathlib import Path
import tempfile
import unittest

import replay


def synthetic_html(fields):
    return ("<table>" + "".join(f"<tr><th>{name}</th><td>{value}</td></tr>" for name, value in fields)
            + "</table>").encode()


def synthetic_lookup():
    return {"gudid": {"device": {
        "identifiers": {"identifier": [{"deviceIdType": "Primary", "deviceId": replay.DI,
                                       "deviceIdIssuingAgency": "GS1"}]},
        "publicDeviceRecordKey": replay.KEY, "brandName": "STA-R Evolution® Expert Series",
        "versionModelNumber": "58978", "catalogNumber": None, "companyName": "DIAGNOSTICA STAGO",
        "deviceRecordStatus": "Published", "devicePublishDate": "2016-09-15T00:00:00.000Z",
        "publicVersionDate": "2022-09-16T00:00:00.000Z", "publicVersionNumber": 4,
        "deviceDescription": "",
    }}}


class Ordinal35Tests(unittest.TestCase):
    def setUp(self):
        self.filed = replay.EXPECTED_DEVICE.copy()

    def test_preserves_distinct_source_fields_and_explicit_null(self):
        i, report = replay.reconcile(synthetic_lookup(), synthetic_lookup(), synthetic_html(self.filed.items()))
        self.assertEqual(i["catalogNumber"], None)
        self.assertEqual(i["versionModelNumber"], "58978")
        self.assertEqual(report[replay.CATALOGUE_FIELD], "58978")
        self.assertEqual(report[replay.MODEL_FIELD], "IVD COAGULATION DEVICE/INSTRUMENT")
        self.assertEqual(report[replay.DI_FIELD], i["primaryDi"])

    def test_same_brand_with_different_di_never_qualifies(self):
        self.filed[replay.DI_FIELD] = "03607450589900"
        with self.assertRaisesRegex(ValueError, "identifier"):
            replay.reconcile(synthetic_lookup(), synthetic_lookup(), synthetic_html(self.filed.items()))

    def test_full_udi_or_model_alone_does_not_fill_an_absent_explicit_di(self):
        self.filed.pop(replay.DI_FIELD)
        self.filed["UDI-Public"] = replay.DI
        with self.assertRaisesRegex(ValueError, "identifier"):
            replay.maude_device(synthetic_html(self.filed.items()))

    def test_noninstrument_or_duplicate_source_fields_fail(self):
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            replay.maude_device(synthetic_html(list(self.filed.items()) + [(replay.DI_FIELD, replay.DI)]))
        self.filed[replay.MODEL_FIELD] = "Model not described"
        with self.assertRaisesRegex(ValueError, "instrument scope"):
            replay.maude_device(synthetic_html(self.filed.items()))

    def test_ignored_fields_are_not_retained_or_used(self):
        fields = list(self.filed.items()) + [("Report Narrative", "Redacted fixture"),
                                           ("Reporter name", "Redacted fixture"), ("UDI-Public", "Not relevant")]
        self.assertEqual(replay.maude_device(synthetic_html(fields)), self.filed)

    def test_dual_selector_mismatch_and_filled_catalogue_fail(self):
        old = synthetic_lookup()
        changed = deepcopy(old)
        changed["gudid"]["device"]["publicVersionNumber"] = 5
        with self.assertRaisesRegex(ValueError, "selectors disagree"):
            replay.reconcile(old, changed, synthetic_html(self.filed.items()))
        changed = deepcopy(old)
        changed["gudid"]["device"]["catalogNumber"] = "58978"
        with self.assertRaisesRegex(ValueError, "catalogue null"):
            replay.reconcile(changed, changed, synthetic_html(self.filed.items()))

    def test_changed_capture_bytes_fail(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "di.json"
            path.write_text("{}")
            with self.assertRaisesRegex(ValueError, "Exact source bytes changed"):
                replay.checked_bytes(path, replay.SOURCE_PINS[0])

    def test_saved_receipt_admits_nothing_and_excludes_extra_fields(self):
        receipt = json.loads((replay.HERE / "receipt.json").read_text())
        self.assertEqual(receipt["counts"]["newPublishedRecords"], 0)
        self.assertEqual(set(receipt["fdaHostedManufacturerReportedDeviceFields"]), replay.MAUDE_FIELDS)
        self.assertEqual(receipt["filingLimits"]["accessGudidCatalogueNumber"], "explicit-null-as-filed")
        self.assertNotIn("deviceDescription", receipt["identity"])
        self.assertTrue(receipt["state"].endswith("pending-admission-review"))

    @unittest.skipUnless(os.environ.get("STAGO_ORDINAL35_ORIGINALS"), "Originals are deliberately not in Git")
    def test_replay_privately_retained_original_bytes(self):
        path = Path(os.environ["STAGO_ORDINAL35_ORIGINALS"])
        actual = json.loads(json.dumps(replay.replay(path, (path / "legacy.json").read_bytes())))
        self.assertEqual(actual, json.loads((replay.HERE / "receipt.json").read_text()))


if __name__ == "__main__":
    unittest.main()
