import json
import os
from pathlib import Path
import unittest

from replay import CLOSED, SEAT, SIREN, HERE, SELECTORS, reconcile, replay, unique_object


class ExactDiagDevTests(unittest.TestCase):
    def test_duplicate_json_field_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON"):
            json.loads('{"siret":"x","siret":"y"}', object_pairs_hook=unique_object)

    def fixture(self):
        baseline = {
            "siren": SIREN, "nom_complet": "DIAGDEV", "nom_raison_sociale": "DIAGDEV",
            "statut_diffusion": "O", "etat_administratif": "A", "date_creation": "2008-04-07",
            "nombre_etablissements": 2, "nombre_etablissements_ouverts": 1,
            "date_mise_a_jour": "2026-12-03T10:10:49", "date_mise_a_jour_insee": "2025-12-06T07:27:07",
            "date_mise_a_jour_rne": "2026-11-10T13:34:15", "opposition_diffusion_commerciale": True,
            "siege": {"siret": SEAT, "est_siege": True, "date_mise_a_jour": "2000-01-01T00:00:00"},
        }
        responses = {}
        for key in SELECTORS:
            rows = [] if key == SIREN else [{
                "siret": key, "est_siege": key == SEAT, "statut_diffusion_etablissement": "O",
                "date_creation": "2013-06-01" if key == SEAT else "2008-04-07",
                "etat_administratif": "A" if key == SEAT else "F",
                "date_fermeture": None if key == SEAT else "2013-06-01",
                "adresse": "SYNTHETIC-NOT-PROJECTED",
            }]
            responses[key] = {"total_results": 1, "total_pages": 1, "page": 1,
                              "results": [{**baseline, "matching_etablissements": rows}]}
        return responses

    def test_minimal_projection_and_whole_denominator(self):
        proof = reconcile(self.fixture())
        self.assertEqual(proof["establishmentCoverage"]["exactCheckedKeys"], 2)
        self.assertEqual([(r["siret"], r["administrativeStatusAtCapture"])
                          for r in proof["establishments"]], [(CLOSED, "F"), (SEAT, "A")])
        self.assertNotIn("SYNTHETIC-NOT-PROJECTED", json.dumps(proof))
        self.assertIsNone(proof["establishmentUpdateTimestampFromMatchingRecords"])
        self.assertNotIn("2000-01-01", json.dumps(proof))

    def test_peer_duplicate_and_role_mismatch(self):
        for field, val in (("siret", SEAT), ("siret", SIREN+"00013"), ("est_siege", True)):
            with self.subTest(field=field, val=val):
                dataset = self.fixture()
                dataset[CLOSED]["results"][0]["matching_etablissements"][0][field] = val
                with self.assertRaisesRegex(ValueError, "wrong exact nested"):
                    reconcile(dataset)
        dataset = self.fixture()
        matches = dataset[CLOSED]["results"][0]["matching_etablissements"]
        matches.append(matches[0])
        with self.assertRaisesRegex(ValueError, "nested result count"):
            reconcile(dataset)

    def test_diffusion_rights_dates_and_denominator_fail_closed(self):
        for field, value in (("opposition_diffusion_commerciale", False),
                             ("date_mise_a_jour", "2026-12-03T10:10:49Z"),
                             ("date_mise_a_jour_rne", "2026-11-11T13:34:15"),
                             ("nombre_etablissements", 3), ("statut_diffusion", "P"),
                             ("siren", "503645666")):
            with self.subTest(field=field):
                dataset = self.fixture()
                dataset[SEAT]["results"][0][field] = value
                with self.assertRaises(ValueError):
                    reconcile(dataset)
        for field, value in (("statut_diffusion_etablissement", "P"),
                             ("date_fermeture", "2007-01-01"),
                             ("date_mise_a_jour_insee", "2026-11-11T13:34:15")):
            with self.subTest(field=field):
                dataset = self.fixture()
                dataset[CLOSED]["results"][0]["matching_etablissements"][0][field] = value
                with self.assertRaises(ValueError):
                    reconcile(dataset)

    @unittest.skipUnless(os.getenv("DIAGDEV_ORIGINALS"), "local original pairs not present")
    def test_both_exact_capture_passes(self):
        a, b = (Path(p) for p in os.environ["DIAGDEV_ORIGINALS"].split(":"))
        receipt = json.loads((HERE / "receipt.json").read_text())
        for key in SELECTORS:
            self.assertEqual((a / f"{key}.json").read_bytes(), (b / f"{key}.json").read_bytes())
        self.assertEqual(replay(a), receipt)
        self.assertEqual(replay(b), receipt)
