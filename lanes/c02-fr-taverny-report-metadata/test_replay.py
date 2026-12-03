import json
import os
from pathlib import Path
import re
import unittest

import replay

ORIGINALS = os.environ.get("TAVERNY_REPORT_ORIGINALS")
HERE = Path(__file__).resolve().parent

COVER = """Unité départementale du Val-d’Oise Cergy-Pontoise, le 24/04/2025
Rapport de l'Inspection des installations classées
Visite d'inspection du 25/03/2025
DIAGNOSTICA STAGO
Références : UD95-2025-270
Code AIOT : 0006510732
95150 Taverny
"""
STATEMENT = """L’exploitant indique avoir notifié au Préfet la cessation de l’activité sur
le site de Franconville en septembre 2023."""


class ScopeTests(unittest.TestCase):
    def verify_cover(self, cover):
        return replay.verify_cover(cover, "2025-03-25", replay.PINS["2025-03-25"])

    def test_cover_keeps_printed_not_attachment_date(self):
        self.verify_cover(COVER)
        with self.assertRaisesRegex(ValueError, "cover date"):
            self.verify_cover(COVER.replace("24/04/2025", "29/04/2025"))

    def test_similar_authority_code_cannot_join(self):
        with self.assertRaisesRegex(ValueError, "printed inspection identity"):
            self.verify_cover(COVER.replace("0006510732", "0006510733"))

    def test_conflicting_authority_code_cannot_join(self):
        with self.assertRaisesRegex(ValueError, "printed inspection identity"):
            self.verify_cover(COVER + "Code AIOT : 0006510733")

    def test_cover_for_wrong_visit_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "cover date"):
            self.verify_cover(COVER.replace("25/03/2025", "29/03/2024"))

    def test_exact_operator_statement_is_not_a_closure_date(self):
        claim = replay.historical_statement(STATEMENT)
        self.assertEqual(claim["monthInReportedAccount"], "2023-09")
        self.assertIsNone(claim["exactNotificationDate"])
        self.assertIsNone(claim["exactActivityCessationDate"])
        self.assertIsNone(claim["independentFranconvilleFacilityIdentifier"])
        self.assertIn("not regulator-confirmed", claim["scope"])

    def test_without_operator_attribution_rejected(self):
        with self.assertRaisesRegex(ValueError, "attribution"):
            replay.historical_statement(STATEMENT.replace("L’exploitant indique avoir", "Le rapport confirme avoir"))

    def test_same_size_tamper_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "unapproved size or digest"):
            replay.pinned(b"tamper", ((6, replay.digest(b"source")),), "fixture")

    def test_previous_visit_witness_drift_is_rejected(self):
        before = (replay.VISIT_DIR / "receipt.json").read_bytes()
        replay.verify_prior_visits(before)
        with self.assertRaisesRegex(ValueError, "existing visit witness changed"):
            replay.verify_prior_visits(before.replace(b"2025-03-25", b"2025-03-26"))

    def test_receipt_is_document_grain_and_has_no_new_visits(self):
        receipt = json.loads((HERE / "receipt.json").read_bytes())
        self.assertEqual(receipt["counts"]["newVisitEventRows"], 0)
        self.assertEqual(receipt["counts"]["additionalCanonicalOrPublishedRows"], 0)
        self.assertEqual(len({record["evidenceId"] for record in receipt["records"]}), 2)
        self.assertEqual({record["existingVisitDateLink"] for record in receipt["records"]}, set(replay.PINS))
        self.assertTrue(all(record["publicPostingDate"] is None
                            and record["lastPublisherUpdateDate"] is None for record in receipt["records"]))
        self.assertEqual(receipt["excludedNeighborSiret"], "30515140900144")


@unittest.skipUnless(ORIGINALS, "set TAVERNY_REPORT_ORIGINALS to run with pinned originals")
class OriginalCaptureTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = Path(ORIGINALS)
        cls.markup = (cls.inputs / "detail.html").read_text()

    def test_originals_replay_exact_receipt(self):
        self.assertEqual(replay.replay(self.inputs), json.loads((HERE / "receipt.json").read_bytes()))

    def test_neighbor_siret_not_accepted(self):
        with self.assertRaisesRegex(ValueError, "exact SIRET"):
            replay.verify_index(self.markup.replace(replay.SIRET, replay.CONTROL))

    def test_modified_attachment_is_rejected_even_when_label_matches(self):
        tampered, changes = re.subn(r'(/inspection/)[^"]+', r'\1wrong-original', self.markup, count=1)
        self.assertEqual(changes, 1)
        with self.assertRaisesRegex(ValueError, "attachment linkage drift"):
            replay.verify_index(tampered)


if __name__ == "__main__":
    unittest.main()
