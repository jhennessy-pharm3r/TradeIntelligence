import copy
import json
import os
import unittest
from pathlib import Path

from replay import HERE, NAME, SEAT, SIREN, reconcile, replay


RECEIPT = json.loads((HERE / "receipt.json").read_text())


def fixture():
    unit = {"siren": SIREN, "nom_complet": NAME, "nom_raison_sociale": NAME, "statut_diffusion": "O",
            "etat_administratif": "A", "opposition_diffusion_commerciale": True,
            "date_creation": "2018-06-29", **RECEIPT["legalUnit"]["updateFieldsAsSupplied"],
            "nombre_etablissements": 1, "nombre_etablissements_ouverts": 1,
            "siege": {"siret": SEAT, "est_siege": True, "date_mise_a_jour_insee": "2000-01-01T08:00:00"},
            "matching_etablissements": [], "adresse": "SYNTHETIC-NOT-PROJECTED"}
    parent = {"results": [unit], "total_results": 1, "total_pages": 1}
    exact = copy.deepcopy(parent)
    exact["results"][0]["matching_etablissements"] = [{
        "siret": SEAT, "est_siege": True, "statut_diffusion_etablissement": "O",
        "date_creation": "2018-06-29", "date_fermeture": None, "etat_administratif": "A",
        "adresse": "SYNTHETIC-NOT-PROJECTED", "activite_principale": "SYNTHETIC-NOT-PROJECTED",
    }]
    return {SIREN: parent, SEAT: exact}


class BiocareReplay(unittest.TestCase):
    def test_both_original_pairs(self):
        raw = os.environ.get("BIOCARE_ORIGINALS")
        if not raw:
            self.skipTest("retained original captures not supplied")
        one, two = map(Path, raw.split(os.pathsep))
        for path in (one, two):
            self.assertEqual(replay(path), RECEIPT)
        for key in (SIREN, SEAT):
            self.assertEqual((one / f"{key}.json").read_bytes(), (two / f"{key}.json").read_bytes())

    def test_exact_projection_omits_unrelated_fields_and_other_clock(self):
        out = reconcile(fixture())
        for k in ("legalUnit", "establishmentUpdateTimestampFromMatchingRecord", "establishments"):
            self.assertEqual(out[k], RECEIPT[k])
        self.assertNotIn("SYNTHETIC-NOT-PROJECTED", json.dumps(out))
        self.assertNotIn("2000-01-01", json.dumps(out))

    def test_adjacent_one_digit_misses_fail_in_each_evidence_role(self):
        for check in ("siren", "seat", "nested"):
            with self.subTest(check=check):
                resp = fixture()
                exact = resp[SEAT]["results"][0]
                if check == "siren":
                    exact["siren"] = SIREN[:-1] + "2"
                elif check == "seat":
                    exact["siege"]["siret"] = SEAT[:-1] + "9"
                else:
                    exact["matching_etablissements"][0]["siret"] = SEAT[:-1] + "9"
                with self.assertRaises(ValueError):
                    reconcile(resp)

    def test_an_incomplete_duplicated_or_changed_denominator_fails(self):
        for count in (0, 2):
            with self.subTest(count=count):
                resp = fixture()
                resp[SEAT]["results"][0]["matching_etablissements"] *= count
                with self.assertRaises(ValueError):
                    reconcile(resp)
        for k, v in (("nombre_etablissements", 2), ("nombre_etablissements_ouverts", 0)):
            resp = fixture()
            resp[SIREN]["results"][0][k] = v
            with self.assertRaises(ValueError):
                reconcile(resp)

    def test_opposition_and_both_public_diffusion_flags_fail_closed(self):
        for key, new in (("opposition_diffusion_commerciale", False), ("statut_diffusion", "P")):
            resp = fixture()
            resp[SIREN]["results"][0][key] = new
            with self.assertRaises(ValueError):
                reconcile(resp)
        resp = fixture()
        resp[SEAT]["results"][0]["matching_etablissements"][0]["statut_diffusion_etablissement"] = "P"
        with self.assertRaises(ValueError):
            reconcile(resp)

    def test_create_state_closure_and_clock_boundaries(self):
        for key, new in (("date_creation", "2018-06-29T00:00:00"),
                         ("date_fermeture", "2021-08-01"),
                         ("etat_administratif", "F"),
                         ("date_mise_a_jour_insee", "2025-12-06T06:11:53")):
            resp = fixture()
            resp[SEAT]["results"][0]["matching_etablissements"][0][key] = new
            with self.assertRaises(ValueError):
                reconcile(resp)
        for new in ("2026-09-25T20:53:51", "2026-09-25T20:53:50Z", None):
            resp = fixture()
            resp[SEAT]["results"][0]["date_mise_a_jour_rne"] = new
            with self.assertRaises(ValueError):
                reconcile(resp)


if __name__ == "__main__":
    unittest.main()
