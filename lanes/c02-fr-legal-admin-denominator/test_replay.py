import copy
import json
import os
import unittest
from pathlib import Path

from replay import HERE, REQUESTS, UNITS, reconcile, replay

RECEIPT = json.loads((HERE / "receipt.json").read_text())


def fixtures():
    responses = {}
    for unit in RECEIPT["units"]:
        key = unit["siren"]
        _, (total, opened), opposed, seat, _ = UNITS[key]
        root = {"siren": key, "nom_raison_sociale": unit["legalNameAsFiled"],
                "statut_diffusion": "O", "opposition_diffusion_commerciale": opposed,
                "nombre_etablissements": total, "nombre_etablissements_ouverts": opened,
                "date_creation": unit["legalUnitRegistryCreationDate"],
                **unit["legalUnitSourceUpdateFieldsAsSupplied"],
                "siege": {"siret": seat, "date_mise_a_jour_insee": "2000-01-01T00:00:00"},
                "matching_etablissements": []}
        responses[key] = {"total_results": 1, "total_pages": 1, "results": [root]}
        for row in unit["establishments"]:
            selector = row["siret"]
            exact = copy.deepcopy(responses[key])
            exact["results"][0]["matching_etablissements"] = [
                {"siret": selector, "est_siege": (selector == seat), "statut_diffusion_etablissement": "O",
                 "date_creation": row["registryCreationDate"], "date_fermeture": row["registryClosureDate"],
                 "etat_administratif": row["administrativeState"], "adresse": "SYNTHETIC-EXCLUDED"}]
            responses[selector] = exact
    return responses


class SeparateDenominators(unittest.TestCase):
    def test_both_exact_original_sets(self):
        stored = os.environ.get("FR_LEGAL_ADMIN_ORIGINALS")
        if not stored:
            self.skipTest("retained originals required")
        a, b = map(Path, stored.split(os.pathsep))
        for p in (a, b):
            self.assertEqual(replay(p), RECEIPT)
        for selector in REQUESTS:
            self.assertEqual((a / f"{selector}.json").read_bytes(), (b / f"{selector}.json").read_bytes())

    def test_projections_disposition_four_separate_unknowns_no_other_details(self):
        out = reconcile(fixtures())
        self.assertEqual(out, RECEIPT["units"])
        self.assertEqual([u["denominator"]["additionalExactKeysUnresolved"] for u in out], [1, 3, 0, 2])
        self.assertEqual([u["denominator"]["status"] for u in out], ["partial", "partial", "complete", "partial"])
        self.assertEqual([e["siret"] for u in out for e in u["establishments"] if e["keyDisposition"] == "new-exact-key"],
                         ["80851427700017"])
        self.assertNotRegex(json.dumps(out), "SYNTHETIC-EXCLUDED|2000-01-01")

    def test_wrong_or_unspecified_key_fails_no_duplicate_rows(self):
        for changed in ("850331356", "40101116800029", ""):
            r = fixtures()
            envelope = r["40101116800028"]["results"][0]
            if len(changed) == 9:
                envelope["siren"] = changed  # true peer with the same registry name
            elif changed:
                envelope["matching_etablissements"][0]["siret"] = changed
            else:
                envelope["matching_etablissements"] *= 2
            with self.subTest(changed=changed), self.assertRaises(ValueError):
                reconcile(r)
        r = fixtures()
        r["40101116800029"] = r["40101116800028"]
        with self.assertRaises(ValueError):
            reconcile(r)

    def test_changed_diffusion_prospecting_clock_or_count_fails(self):
        for k, val in (("statut_diffusion", "P"), ("opposition_diffusion_commerciale", True),
                       ("date_mise_a_jour", "2026-12-03T10:19:00"), ("nombre_etablissements", 2)):
            r = fixtures()
            r["51160398700021"]["results"][0][k] = val
            with self.subTest(k=k), self.assertRaises(ValueError):
                reconcile(r)

    def test_denominator_is_not_status_attribution_for_unknown_rows(self):
        for k, val in (("statut_diffusion_etablissement", "P"), ("date_mise_a_jour_insee", "2026-01-01T00:00:00"),
                       ("date_fermeture", "2025-01-01"), ("est_siege", True)):
            r = fixtures()
            target = "40101116800028" if k == "est_siege" else "80851427700017"
            r[target]["results"][0]["matching_etablissements"][0][k] = val
            with self.subTest(k=k), self.assertRaises(ValueError):
                reconcile(r)
