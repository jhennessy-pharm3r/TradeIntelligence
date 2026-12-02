import copy
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import LABELER, ROWS, build, checked_ledgers, common, listed, pairs_distinct, pinned_discovery


def fixture(row):
    _, di, key, brand, model, version, version_date, _, _ = row
    return {"gudid": {"device": {
        "identifiers": {"identifier": [{"deviceIdType": "Primary", "deviceId": di, "deviceIdIssuingAgency": "GS1"}]},
        "publicDeviceRecordKey": key, "brandName": brand, "companyName": LABELER,
        "versionModelNumber": model, "catalogNumber": None, "deviceRecordStatus": "Published",
        "devicePublishDate": "2016-09-12T00:00:00.000Z", "publicVersionNumber": version,
        "publicVersionDate": version_date + "T00:00:00.000Z", "notInScope": "excluded",
    }}}


class NarrowScope(unittest.TestCase):
    def test_only_exact_metadata_including_original_spacing(self):
        ids = [listed(fixture(r), r) for r in ROWS]
        self.assertEqual([x["brand"] for x in ids], ["Destiny Plus", "KC® 1 Delta ", "KC® 4 Delta"])
        self.assertEqual([x["versionModelNumber"] for x in ids], ["H01000P", "G05000", "N04000"])
        self.assertEqual([x["publicVersionDate"] for x in ids], ["2026-01-07", "2018-03-29", "2018-03-29"])
        for r in ids:
            self.assertEqual(r["reportedLabeler"], "TCOAG IRELAND LIMITED")
            self.assertEqual(r["devicePublishDate"], "2016-09-12")
            self.assertIsNone(r["catalogNumber"])
            self.assertNotIn("notInScope", r)
            self.assertNotIn("deviceRecordStatus", r)

    def test_wrong_record_label_role_status_or_catalogue_fails_closed(self):
        row = ROWS[1]
        for field, value in (("publicDeviceRecordKey", ROWS[0][2]), ("brandName", row[3].strip()),
                             ("companyName", "TCOAG IRELAND LTD"), ("catalogNumber", row[4]),
                             ("publicVersionNumber", "2"), ("deviceRecordStatus", "Retired")):
            with self.subTest(field=field), self.assertRaises(ValueError):
                p = fixture(row)
                p["gudid"]["device"][field] = value
                listed(p, row)
        a = fixture(row)
        del a["gudid"]["device"]["catalogNumber"]
        with self.assertRaises(KeyError):
            listed(a, row)
        a = fixture(row)
        ids = a["gudid"]["device"]["identifiers"]["identifier"]
        ids.append(copy.deepcopy(ids[0]))
        with self.assertRaisesRegex(ValueError, "one exact primary"):
            listed(a, row)
        with self.assertRaises(ValueError):
            listed(fixture(ROWS[2]), ROWS[0])

    def test_nonoverlap_checks_di_and_public_key_independently(self):
        pairs = [(r[1], r[2]) for r in ROWS]
        pairs_distinct(pairs, [("prior-di", "prior-key")])
        for overlap in [(pairs[0][0],"other"),("other",pairs[1][1])]:
            with self.assertRaisesRegex(ValueError, "prior DI or key"):
                pairs_distinct(pairs, [overlap])
        for duplicate in [(pairs[0][0],"other"),("other",pairs[1][1])]:
            with self.assertRaisesRegex(ValueError, "duplicate selected"):
                pairs_distinct(pairs + [duplicate], [])

    def test_wrong_fingerprints_never_produce_a_projection(self):
        with self.assertRaisesRegex(ValueError, "frozen candidate"):
            pinned_discovery(b"{}")
        with self.assertRaisesRegex(ValueError, "canonical identity"):
            checked_ledgers(b"{}")
        with TemporaryDirectory() as folder:
            p = Path(folder) / "original.json"
            p.write_bytes(b" " * ROWS[0][-2])
            with self.assertRaisesRegex(ValueError, "fingerprints differ"):
                common.exact_bytes(p, {"bytes": ROWS[0][-2], "sha256": ROWS[0][-1]})

    @unittest.skipUnless(all(os.getenv(k) for k in ("TCOAG_UDI_LEGACY", "TCOAG_UDI_BASELINE", "TCOAG_UDI_ORIGINALS")),
                         "exact original and pinned baseline inputs not supplied")
    def test_originals_replay_byte_identically_and_prior_ledgers_reconcile(self):
        baseline = Path(os.environ["TCOAG_UDI_BASELINE"]).read_bytes()
        self.assertEqual(len(checked_ledgers(baseline)),12)
        result = build(Path(os.environ["TCOAG_UDI_LEGACY"]).read_bytes(), baseline,
                       Path(os.environ["TCOAG_UDI_ORIGINALS"]))
        raw = (json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode()
        self.assertEqual(raw, Path(__file__).with_name("receipt.json").read_bytes())
