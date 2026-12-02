"""Focused controls for the exact historical correction and private-original replay."""
import json
import os
from pathlib import Path
import subprocess
import unittest

import replay


@unittest.skipUnless(os.environ.get("ES_BORME_ORIGINALS") and os.environ.get("ES_BORME_UPSTREAM"),
                     "set private exact original directory and frozen read-only ImportDemo checkout")
class GazetteControls(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.directory = Path(os.environ["ES_BORME_ORIGINALS"])
        cls.roster = subprocess.check_output(
            ["git", "-C", os.environ["ES_BORME_UPSTREAM"], "show", replay.ROSTER["commit"] + ":" + replay.ROSTER["path"]],
            env={**os.environ, "GIT_NO_LAZY_FETCH": "1"})
        cls.first, cls.second = (replay.extract(cls.directory / label, spec)
                                 for label, spec in zip(("earlier", "correction"), replay.SPECS, strict=True))

    def test_reproduces_receipt_and_no_non_granted_fields(self):
        expected = Path(__file__).with_name("receipt.json").read_bytes()
        data = replay.build(self.roster, self.directory)
        self.assertEqual((json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode(), expected)
        self.assertEqual(set(data["historicalObservation"]), {
            "jurisdiction", "registry", "registrySheetAsFiled", "legalNameAsFiled",
            "historicalRegisteredOfficeAsCorrected", "correctionOf",
        })
        self.assertEqual([(n["recordedOn"], n["publishedOn"]) for n in data["gazetteNotices"]],
                         [("2011-10-31", "2011-11-15"), ("2011-12-22", "2012-01-04")])
        self.assertNotIn("ERNST", expected.decode())
        self.assertNotIn("08908", expected.decode())
        self.assertNotIn("S.L.U.", expected.decode())

    def test_two_pinned_originals_and_reuse_pin_fail_closed(self):
        for file, spec in zip(("earlier", "correction"), replay.SPECS, strict=True):
            with self.subTest(file=file):
                raw = (self.directory / file).read_bytes()
                with self.assertRaisesRegex(ValueError, "original pin changed"):
                    replay.verify_pin(raw[:-1] + bytes([raw[-1] ^ 1]), spec["bytes"], spec["sha256"], file)
        with self.assertRaisesRegex(ValueError, "original pin changed"):
            replay.verify_rights((self.directory / "rights").read_bytes() + b" ")
        with self.assertRaisesRegex(ValueError, "frozen roster pin"):
            replay.verify_roster(self.roster + b" ")

    def test_entity_key_label_or_recorded_date_drift_fails_closed(self):
        for before, after, error in (
            ("4990 - DIAGNOSTICA STAGO SL.", "4990 - DIAGNOSTICA STAGO SLU.", "filed legal name"),
            ("H B 414823, I/A 12 (22.12.11)", "H B 414824, I/A 12 (22.12.11)", "registry sheet"),
            ("H B 414823, I/A 12 (22.12.11)", "H B 414823, I/A 12 (30.12.11)", "registry sheet"),
            ("BORME-A-2012-3-08", "BORME-A-2012-3-09", "publication/page"),
        ):
            with self.subTest(before=before):
                self.assertIn(before, self.second)
                with self.assertRaisesRegex(ValueError, error):
                    replay.project(self.first, self.second.replace(before, after))

    def test_duplicate_or_neighbor_notice_cannot_supply_target_key(self):
        with self.assertRaisesRegex(ValueError, "duplicate exact notice"):
            replay.project(self.first, self.second + "\n    4990 - DIAGNOSTICA STAGO SL.\n")
        wrong = self.second.replace("H B 414823, I/A 12 (22.12.11)", "H B 414824, I/A 12 (22.12.11)")
        wrong += "\n    8999 - OTHER NOTICE.\nH B 414823, I/A 12 (22.12.11).\n"
        with self.assertRaisesRegex(ValueError, "registry sheet"):
            replay.project(self.first, wrong)

    def test_unlinked_or_changed_correction_cannot_present_office(self):
        for before, after in (("REF. 451417.", "REF. 451418."),
                              ("PLAZA EUROPA, 9-11", "PLAZA EUROPA, 9-13"),
                              ("RECTIFICACION INSCRIPCION 10", "RECTIFICACION INSCRIPCION 11")):
            with self.subTest(before=before):
                self.assertIn(before, self.second)
                with self.assertRaisesRegex(ValueError, "backward reference"):
                    replay.project(self.first, self.second.replace(before, after))


if __name__ == "__main__":
    unittest.main()
