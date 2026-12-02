import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import BR21, BR23, CH_IDS, CH_NAME, LANE, brazil, cnpj_ok, json_strict, swiss, verify

RECEIPT = json_strict((LANE / "receipt.json").read_bytes())
ORIGINALS = os.environ.get("ORG_ID_ORIGINALS")
ROSTER = os.environ.get("ORG_ID_FROZEN_ROSTER")


class ReceiptTests(unittest.TestCase):
    def test_fixed_universe_and_no_downstream_promotion(self):
        c = RECEIPT["coverage"]
        self.assertEqual((c["frozenRosterRows"], c["consideredLeadIds"]), (41, 3))
        self.assertEqual(c["leadsWithBoundedEvidence"] + c["heldLeadIds"], c["consideredLeadIds"])
        self.assertEqual((c["publishedAdministrativeObservations"], c["distinctPublishedAdministrativeIdentifiers"]), (3, 5))
        self.assertEqual(sum(c[k] for k in ("verifiedOwnershipIntervals", "resolvedPhysicalSites",
                                           "qualifiedExternalPartners", "canonicalOrRuntimeChanges")), 0)
        self.assertEqual(len(RECEIPT["originals"]), c["originalsSupportingObservations"])
        self.assertNotIn("AU", RECEIPT["observations"])
        self.assertEqual([x["leadId"] for x in RECEIPT["decisions"]], ["STAGO-024", "STAGO-026", "STAGO-037"])

    def test_cnpj_significant_digits_and_check_digits_are_not_interchangeable(self):
        self.assertTrue(cnpj_ok("22.260.124/0001-49"))
        self.assertTrue(cnpj_ok("22.260.124/0002-20"))
        self.assertFalse(cnpj_ok("22.260.124/0001-20"))
        self.assertFalse(cnpj_ok("22.260.124/0002-49"))
        self.assertFalse(cnpj_ok("00.000.000/0000-00"))

    def test_reject_duplicate_record_fields(self):
        with self.assertRaisesRegex(ValueError, "duplicate"):
            json_strict('{"results":{"bindings":[]},"results":{"bindings":[]}}')


@unittest.skipUnless(ORIGINALS and ROSTER, "retained originals and frozen roster are not redistributed")
class OriginalTests(unittest.TestCase):
    def read(self, name):
        return (Path(ORIGINALS) / name).read_bytes()

    def test_offline_exact_receipt(self):
        self.assertEqual(verify(Path(ORIGINALS), Path(ROSTER).read_bytes(), RECEIPT), RECEIPT["coverage"])

    def test_dates_and_different_cnpj_keys(self):
        old = brazil(self.read(BR21), "2021")
        new = brazil(self.read(BR23), "2023")
        self.assertNotEqual(old["cnpjAsPublished"], new["cnpjAsPublished"])
        self.assertNotIn("amendmentSignatureDateAsReported", old)
        self.assertEqual(new["amendmentSignatureDateAsReported"], "2023-04-18")
        self.assertEqual(new["publicationDate"], "2023-04-20")
        with self.assertRaisesRegex(ValueError, "name and CNPJ"):
            brazil(self.read(BR23).replace(b"22.260.124/0001-49", b"22.260.124/0002-20"), "2023")
        with self.assertRaisesRegex(ValueError, "amendment date"):
            brazil(self.read(BR23).replace(b"18 de abril de 2023", b"19 de abril de 2023"), "2023")

    def test_swiss_other_entity_mismatch_duplicate_and_domicile_are_rejected(self):
        name, ids = self.read(CH_NAME), self.read(CH_IDS)
        self.assertIsNone(swiss(name, ids)["registryEffectiveDate"])
        with self.assertRaisesRegex(ValueError, "wrong Zefix resource"):
            swiss(name.replace(b"1030571", b"1030572"), ids)
        with self.assertRaisesRegex(ValueError, "different legal unit"):
            swiss(name, ids.replace(b"/company/1030571/UID/", b"/company/1030572/UID/"))
        with self.assertRaisesRegex(ValueError, "domicile"):
            swiss(name, ids.replace(b"Glattbrugg", b"Zurich"))
        repeated = json_strict(ids)
        repeated["results"]["bindings"][0] = repeated["results"]["bindings"][1]
        with self.assertRaisesRegex(ValueError, "duplicate"):
            swiss(name, json.dumps(repeated).encode())

    def test_original_hash_enforced_before_parsing(self):
        with tempfile.TemporaryDirectory() as temp:
            for name in RECEIPT["originals"]:
                raw = self.read(name) + (b" " if name == CH_NAME else b"")
                (Path(temp) / name).write_bytes(raw)
            with self.assertRaisesRegex(ValueError, "original drift"):
                verify(Path(temp), Path(ROSTER).read_bytes(), RECEIPT)
