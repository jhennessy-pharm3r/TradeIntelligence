from copy import deepcopy
import json
import os
from pathlib import Path
import unittest

from replay import SCOPE, disjoint, pinned, project, replay

HERE = Path(__file__).resolve().parent
ORIGINALS = os.environ.get("HEMOSONICS_UDI_ORIGINALS")


class ExactLabels(unittest.TestCase):
    def test_partial_overlap_negative(self):
        selected = [(s[1], s[2]) for s in SCOPE]
        disjoint(selected, [])
        for prior in ([("other DI", selected[0][1])], [(selected[1][0], "other key")]):
            with self.assertRaisesRegex(ValueError, "overlap"):
                disjoint(selected, prior)

    def test_duplicate_json_and_wrong_pins_fail(self):
        from hashlib import sha256
        data = b'{"catalogNumber":null,"catalogNumber":"KT-0039"}'
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            pinned(data, sha256(data).hexdigest(), len(data))
        with self.assertRaisesRegex(ValueError, "fingerprint"):
            pinned(b"{}", SCOPE[0][-1], SCOPE[0][-2])

    @unittest.skipUnless(ORIGINALS, "Direct originals not supplied")
    def test_frozen_scope_exact_receipt(self):
        result = replay(Path(ORIGINALS),
                        Path(os.environ["HEMOSONICS_UDI_COMPARATOR"]).read_bytes(),
                        Path(os.environ["HEMOSONICS_UDI_BASELINE"]).read_bytes())
        expected = json.loads((HERE / "receipt.json").read_bytes())
        self.assertEqual(result, expected)
        self.assertEqual(result["coverage"]["knownVerifiedPriorPairs"], 15)
        r1, r2 = [r["identity"] for r in result["records"]]
        self.assertIsNone(r1["catalogNumber"])
        self.assertEqual(r2["catalogNumber"], "KT-0039")
        self.assertEqual(r2["versionModelNumber"], "KT-0039")
        self.assertNotEqual(r1["scopeLabel"], r2["scopeLabel"])
        for r in (r1, r2):
            self.assertNotIn("deviceDescription", r)
            self.assertNotIn("deviceRecordStatus", r)

    @unittest.skipUnless(ORIGINALS, "Direct originals not supplied")
    def test_same_caption_different_di_key_never_join(self):
        one, two = [json.loads((Path(ORIGINALS) / f"{n}-di.json").read_bytes()) for n in (99, 100)]
        self.assertEqual(one["gudid"]["device"]["brandName"], two["gudid"]["device"]["brandName"])
        with self.assertRaisesRegex(ValueError, "DI and public key"):
            project(two, SCOPE[0])
        with self.assertRaisesRegex(ValueError, "DI and public key"):
            project(one, SCOPE[1])

    @unittest.skipUnless(ORIGINALS, "Direct originals not supplied")
    def test_null_missing_role_and_publication_vintage(self):
        raw = json.loads((Path(ORIGINALS) / "99-di.json").read_bytes())
        for key, bad, expected in (
            ("catalogNumber", "HS-002", "identity"),
            ("deviceDescription", "Ordinary scope unconfirmed", "scope"),
            ("companyName", "Unknown legal entity", "identity"),
            ("publicVersionStatus", "Retired", "status"),
            ("devicePublishDate", "2019-04-25T00:00:00.000Z", "date"),
            ("publicVersionNumber", True, "date"),
        ):
            changed = deepcopy(raw)
            changed["gudid"]["device"][key] = bad
            with self.assertRaisesRegex(ValueError, expected):
                project(changed, SCOPE[0])
        del raw["gudid"]["device"]["catalogNumber"]
        with self.assertRaisesRegex(ValueError, "identity"):
            project(raw, SCOPE[0])
