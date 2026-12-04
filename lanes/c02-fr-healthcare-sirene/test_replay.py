import copy
import json
import os
from pathlib import Path
import unittest

from replay import HERE, SIREN, SEAT, reconcile, replay, unique_object


class HealthcareScopeTests(unittest.TestCase):
    def setup_fixture(self):
        unit = {
            "siren": SIREN, "nom_complet": "STAGO HEALTHCARE", "nom_raison_sociale": "STAGO HEALTHCARE",
            "statut_diffusion": "O", "etat_administratif": "A", "date_creation": "2018-12-19",
            "nombre_etablissements": 1, "nombre_etablissements_ouverts": 1,
            "date_mise_a_jour": "2026-12-03T10:25:03", "date_mise_a_jour_insee": "2025-12-06T10:42:35",
            "date_mise_a_jour_rne": "2026-09-25T23:04:20", "opposition_diffusion_commerciale": False,
            "siege": {"siret": SEAT, "est_siege": True, "date_mise_a_jour": "2000-01-01T00:00:00",
                      "adresse": "SYNTHETIC-PRIVATE-KEY-NOT-PROJECTED"},
            "matching_etablissements": [],
        }
        record = {"siret": SEAT, "est_siege": True, "statut_diffusion_etablissement": "O",
                  "etat_administratif": "A", "date_creation": "2018-12-19", "date_fermeture": None}
        exact = copy.deepcopy(unit)
        exact["matching_etablissements"] = [record]
        return {k: {"total_results": 1, "total_pages": 1, "page": 1, "results": [row]}
                for k, row in ((SIREN, unit), (SEAT, exact))}

    def test_one_authoritative_seat_one_safe_projection(self):
        projection = reconcile(self.setup_fixture())
        self.assertEqual(projection["coverage"], {"sourceReported": 1, "exactChecked": 1,
                                                 "unresolved": 0, "existingExactKeys": 0, "newExactKeys": 1})
        self.assertEqual([r["siret"] for r in projection["establishments"]], [SEAT])
        self.assertIs(projection["legalUnit"]["opposition_diffusion_commerciale"], False)
        self.assertIsNone(projection["establishmentUpdateTimestampFromMatchingRecord"])
        self.assertNotIn("SYNTHETIC-PRIVATE", json.dumps(projection))
        self.assertNotIn("2000-01-01", json.dumps(projection))

    def test_distinct_legal_entity_and_seat_negatives(self):
        for field, value in (("siren", "989844345"), ("nom_complet", "STAGO HOLDING"),
                             ("siren", "844852088"), ("nombre_etablissements", 2)):
            with self.subTest(field=field, value=value):
                responses = self.setup_fixture()
                responses[SEAT]["results"][0][field] = value
                with self.assertRaises(ValueError):
                    reconcile(responses)
        responses = self.setup_fixture()
        responses[SEAT]["results"][0]["matching_etablissements"][0]["siret"] = SIREN + "00016"
        with self.assertRaisesRegex(ValueError, "wrong exact nested"):
            reconcile(responses)
        responses = self.setup_fixture()
        responses[SEAT]["results"][0]["matching_etablissements"] *= 2
        with self.assertRaisesRegex(ValueError, "one nested"):
            reconcile(responses)

    def test_dates_rights_and_unknowns_fail_closed(self):
        for field, value in (("opposition_diffusion_commerciale", True), ("opposition_diffusion_commerciale", None),
                             ("opposition_diffusion_commerciale", 0), ("statut_diffusion", "P"),
                             ("date_mise_a_jour_rne", "2026-09-25T23:04:20Z"),
                             ("date_mise_a_jour", "2026-12-03T10:25:04")):
            responses = self.setup_fixture()
            responses[SEAT]["results"][0][field] = value
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                reconcile(responses)
        for field, value in (("statut_diffusion_etablissement", "P"), ("date_fermeture", "2020-01-01"),
                             ("date_mise_a_jour_rne", "2026-09-25T23:04:20")):
            responses = self.setup_fixture()
            responses[SEAT]["results"][0]["matching_etablissements"][0][field] = value
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                reconcile(responses)

    def test_duplicate_json_fields_rejected(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON"):
            json.loads('{"siren":"x","siren":"y"}', object_pairs_hook=unique_object)

    @unittest.skipUnless(os.getenv("STAGO_HEALTHCARE_ORIGINALS"), "local original pairs not present")
    def test_both_author_observed_original_sets(self):
        a, b = (Path(p) for p in os.environ["STAGO_HEALTHCARE_ORIGINALS"].split(":"))
        for selector in (SIREN, SEAT):
            self.assertEqual((a / f"{selector}.json").read_bytes(), (b / f"{selector}.json").read_bytes())
        receipt = json.loads((HERE / "receipt.json").read_text())
        self.assertEqual(replay(a), receipt)
        self.assertEqual(replay(b), receipt)
