import copy
import json
import os
import unittest
from pathlib import Path

from replay_agrobio import CLOCKS, HERE, HISTORICAL, REQUESTS, SEAT, SIREN, reconcile, replay

RECEIPT = json.loads((HERE / "receipt.json").read_bytes())


class AgroBioReplayTests(unittest.TestCase):
    def setUp(self):
        parent = {"siren": SIREN, "nom_complet": "AGRO BIO", "statut_diffusion": "O",
                  "nombre_etablissements": 2, "nombre_etablissements_ouverts": 1,
                  "opposition_diffusion_commerciale": False,
                  "siege": {"siret": SEAT, "date_mise_a_jour_insee": "2001-02-03T04:05:06"},
                  "matching_etablissements": [], **RECEIPT["legalUnit"]["updateFieldsAsSupplied"]}
        self.units = {key: copy.deepcopy(parent) for key in REQUESTS}
        self.responses = {key: {"total_results": 1, "results": [unit]} for key, unit in self.units.items()}
        for entry in RECEIPT["establishments"]:
            key = entry["siret"]
            self.units[key]["matching_etablissements"].append({
                "siret": key, "est_siege": key == SEAT, "statut_diffusion_etablissement": "O",
                "etat_administratif": entry["administrativeState"], "date_creation": entry["registryCreationDate"],
                "date_fermeture": entry["registryClosureDate"], "not_projected": "excluded-fixture",
            })
        self.historical = self.units[HISTORICAL]["matching_etablissements"][0]

    def test_reconciles_one_exact_new_key_and_separate_seat_only(self):
        projected = reconcile(self.responses)
        self.assertEqual(projected["legalUnit"], RECEIPT["legalUnit"])
        self.assertEqual(projected["establishments"], RECEIPT["establishments"])
        self.assertIsNone(projected["establishmentUpdateTimestampFromMatchingRecords"])
        self.assertEqual([(r["siret"], r["coverageDisposition"]) for r in projected["establishments"]],
                         [(HISTORICAL, "new-exact-key"), (SEAT, "prior-reviewed-seat")])
        self.assertNotIn("excluded-fixture", json.dumps(projected))
        self.assertNotIn("2001-02-03T04:05:06", json.dumps(projected))

    def test_no_replacement_with_similarly_named_or_adjoining_key(self):
        self.units[SIREN]["siren"] = "347897985"
        with self.assertRaisesRegex(ValueError, "wrong legal-unit"):
            reconcile(self.responses)
        self.units[SIREN]["siren"] = SIREN
        self.historical["siret"] = SEAT
        with self.assertRaisesRegex(ValueError, "wrong exact SIRET"):
            reconcile(self.responses)

    def test_no_coercion_of_changed_rights_status(self):
        for changed in (True, None, 0, "false"):
            with self.subTest(flag=changed):
                self.units[HISTORICAL]["opposition_diffusion_commerciale"] = changed
                with self.assertRaisesRegex(ValueError, "changed RNE"):
                    reconcile(self.responses)
        self.units[HISTORICAL]["opposition_diffusion_commerciale"] = False
        self.historical["statut_diffusion_etablissement"] = "P"
        with self.assertRaisesRegex(ValueError, "not O"):
            reconcile(self.responses)
        self.historical["statut_diffusion_etablissement"] = "O"
        self.units[SEAT]["statut_diffusion"] = "P"
        with self.assertRaisesRegex(ValueError, "not O"):
            reconcile(self.responses)

    def test_clocks_remain_distinct_and_nested_clock_not_admitted(self):
        for clock in CLOCKS:
            with self.subTest(clock=clock):
                original = self.units[SEAT][clock]
                self.units[SEAT][clock] = "2020-01-02T03:04:05"
                with self.assertRaisesRegex(ValueError, "clocks changed"):
                    reconcile(self.responses)
                self.units[SEAT][clock] = original
                self.historical[clock] = original
                with self.assertRaisesRegex(ValueError, "unexpected nested"):
                    reconcile(self.responses)
                del self.historical[clock]

    def test_invalid_dates_and_parent_denominator_cannot_fill_a_gap(self):
        self.historical["date_fermeture"] = "1950-01-01"
        with self.assertRaisesRegex(ValueError, "state or dates"):
            reconcile(self.responses)
        self.historical["date_fermeture"] = "2021-01-08"
        self.units[SEAT]["nombre_etablissements_ouverts"] = 2
        with self.assertRaisesRegex(ValueError, "denominator"):
            reconcile(self.responses)

    def test_missing_or_duplicate_exact_selector_does_not_admit(self):
        historical = self.responses.pop(HISTORICAL)
        with self.assertRaisesRegex(ValueError, "incomplete exact selector"):
            reconcile(self.responses)
        self.responses[HISTORICAL] = historical
        self.units[HISTORICAL]["matching_etablissements"].append(copy.deepcopy(self.historical))
        with self.assertRaisesRegex(ValueError, "one exact nested"):
            reconcile(self.responses)

    def test_both_actual_capture_pairs(self):
        originals = os.getenv("AGROBIO_ORIGINALS")
        if not originals:
            self.skipTest("No original capture directories provided")
        for path in originals.split(os.pathsep):
            self.assertEqual(replay(Path(path)), RECEIPT)
