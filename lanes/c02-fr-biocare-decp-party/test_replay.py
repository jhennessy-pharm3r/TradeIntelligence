import copy
import json
import os
from pathlib import Path
import unittest

import replay

HERE = Path(__file__).resolve().parent
FIXTURE = {"total_count": 1, "results": [{
    "id": replay.CONTRACT, "acheteur_id": replay.BUYER,
    "datenotification": "2026-01-08", "datepublicationdonnees": "2026-01-11",
    "titulaire_id_1": replay.HOLDER, "titulaire_typeidentifiant_1": "SIRET",
}]}


class ExactTests(unittest.TestCase):
    def test_retains_only_one_exact_administrative_tuple(self):
        facts = replay.administrative_record(FIXTURE)
        self.assertEqual(set(facts), {"contractIdAsFiled", "buyerIdAsFiled",
                                     "holderPosition1SiretAsFiled", "noticeReceiptDateAsFiled",
                                     "essentialDataPublicationDateAsFiled"})
        self.assertNotEqual(facts["noticeReceiptDateAsFiled"], facts["essentialDataPublicationDateAsFiled"])

    def test_same_contract_with_wrong_buyer_not_accepted(self):
        p = copy.deepcopy(FIXTURE)
        p["results"][0]["acheteur_id"] = "00000000000000"
        with self.assertRaisesRegex(ValueError, "wrong exact buyer"):
            replay.administrative_record(p)

    def test_exact_key_and_siret_type_required_in_position_one(self):
        for name, value in [("titulaire_id_1", "00000000000000"), ("titulaire_typeidentifiant_1", "TVA")]:
            p = copy.deepcopy(FIXTURE)
            p["results"][0][name] = value
            with self.assertRaisesRegex(ValueError, "wrong exact SIRET holder"):
                replay.administrative_record(p)

    def test_multiple_hits_and_unrequested_fields_stop(self):
        p = {"results": FIXTURE["results"] * 2, "total_count": 2}
        with self.assertRaisesRegex(ValueError, "one unique"):
            replay.administrative_record(p)
        p = copy.deepcopy(FIXTURE)
        p["results"][0]["unexpected"] = "synthetic extra field"
        with self.assertRaisesRegex(ValueError, "unexpected administrative"):
            replay.administrative_record(p)

    def test_date_meaning_not_swapped(self):
        p = copy.deepcopy(FIXTURE)
        p["results"][0]["datepublicationdonnees"] = "2026-01-07"
        with self.assertRaisesRegex(ValueError, "chronology"):
            replay.administrative_record(p)

    def test_prior_identity_requires_exact_pin_and_keeps_prospecting_out(self):
        original = (replay.HERE.parents[1] / replay.JOIN_PATH).read_bytes()
        witness = replay.registry_reference(original)
        self.assertEqual(witness["exactSiretLink"], replay.HOLDER)
        self.assertIn("not for commercial prospecting", witness["useRestriction"])
        with self.assertRaisesRegex(ValueError, "prior exact registry evidence changed"):
            replay.registry_reference(original + b" ")

    @unittest.skipUnless(os.environ.get("DECP_BIOCARE_ORIGINALS"), "set two original capture directories")
    def test_both_exact_original_capture_sets(self):
        results = [replay.replay(Path(d)) for d in os.environ["DECP_BIOCARE_ORIGINALS"].split(os.pathsep)]
        self.assertEqual(len(results), 2)
        self.assertEqual(results, [json.loads((HERE / "receipt.json").read_bytes())] * 2)
