import copy
import json
import os
import unittest
from pathlib import Path

from replay_biocytex import CLOCKS, HERE, KEYS, ROOT, SEAT, reconcile, replay

RECEIPT = json.loads((HERE/"receipt.json").read_bytes())


class BioCytexReplayTests(unittest.TestCase):
    def setUp(self):
        parent = {
            "siren":ROOT, "nom_complet":"BIOCYTEX", "statut_diffusion":"O",
            "nombre_etablissements":3, "nombre_etablissements_ouverts":1,
            "opposition_diffusion_commerciale":False, "siege":{"siret":SEAT}, "matching_etablissements":[],
            **RECEIPT["legalUnit"]["updateFieldsAsSupplied"],
        }
        self.envelopes = {key:copy.deepcopy(parent) for key in KEYS}
        self.records = {key:{"total_results":1, "results":[self.envelopes[key]]} for key in KEYS}
        for r in RECEIPT["establishments"]:
            self.envelopes[r["siret"]]["matching_etablissements"].append({
                "siret":r["siret"], "statut_diffusion_etablissement":"O", "est_siege":r["siret"] == SEAT,
                "etat_administratif":r["administrativeState"], "libelle_commune":r["registeredMunicipality"],
                "date_creation":r["registryCreationDate"], "date_fermeture":r["registryClosureDate"],
                "not_projected":"private-field-fixture",
            })
        self.nested = self.envelopes[KEYS[1]]["matching_etablissements"][0]

    def test_projection_reconciles_one_parent_two_new_keys_no_private_fields(self):
        projection = reconcile(self.records)
        self.assertEqual(projection["legalUnit"], RECEIPT["legalUnit"])
        self.assertEqual(projection["establishments"], RECEIPT["establishments"])
        self.assertIsNone(projection["establishmentUpdateTimestampFromMatchingRecords"])
        self.assertNotIn("private-field-fixture", json.dumps(projection))
        self.assertEqual(sum(r["coverageDisposition"] == "new-exact-key" for r in projection["establishments"]), 2)

    def test_mismatched_key_or_closed_field_does_not_admit(self):
        self.nested["siret"] = SEAT
        with self.assertRaisesRegex(ValueError, "wrong nested"):
            reconcile(self.records)
        self.nested["siret"] = KEYS[1]
        self.nested["date_fermeture"] = "1980-01-01"
        with self.assertRaisesRegex(ValueError, "invalid administrative"):
            reconcile(self.records)

    def test_changed_rights_flags_do_not_admit(self):
        self.envelopes[ROOT]["opposition_diffusion_commerciale"] = True
        with self.assertRaisesRegex(ValueError, "RNE opposition flag changed"):
            reconcile(self.records)
        self.envelopes[ROOT]["opposition_diffusion_commerciale"] = False
        self.nested["statut_diffusion_etablissement"] = "P"
        with self.assertRaisesRegex(ValueError, "not publicly diffused"):
            reconcile(self.records)

    def test_date_is_not_inherited_or_silently_replaced(self):
        self.nested[CLOCKS[1]] = "2025-12-06T08:35:36"
        with self.assertRaisesRegex(ValueError, "unexpected nested update"):
            reconcile(self.records)
        del self.nested[CLOCKS[1]]
        self.envelopes[KEYS[1]][CLOCKS[1]] = "2025-12-01T08:35:36"
        with self.assertRaisesRegex(ValueError, "parent update clocks changed"):
            reconcile(self.records)

    def test_incomplete_and_duplicate_cohort_fails_closed(self):
        missing = self.records.pop(KEYS[1])
        with self.assertRaisesRegex(ValueError, "selector set mismatch"):
            reconcile(self.records)
        self.records[KEYS[1]] = missing
        self.envelopes[KEYS[1]]["matching_etablissements"].append(copy.deepcopy(self.nested))
        with self.assertRaisesRegex(ValueError, "not one exact nested result"):
            reconcile(self.records)

    def test_actual_capture_pairs(self):
        captured = os.getenv("BIOCYTEX_ORIGINALS")
        if not captured:
            self.skipTest("No original capture directories provided")
        for directory in captured.split(os.pathsep):
            self.assertEqual(replay(Path(directory)), RECEIPT)
