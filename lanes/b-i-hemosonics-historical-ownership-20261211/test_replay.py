"""Offline receipt checks and optional replay of the pinned original sources."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
RECEIPT = HERE / "receipt.json"
DATA = json.loads(RECEIPT.read_bytes())


class HistoricalOwnershipTests(unittest.TestCase):
    def test_docket_and_pdf_filename_are_distinct(self):
        court = DATA["docket"]
        self.assertEqual((court["number"], court["filed"], court["sourcePhysicalPage"]),
                         ("20-853", "2021-03-19", 3))
        self.assertIn("public/20-853.html", court["source"])
        self.assertIn("/20/20-853/", court["mainDocument"])
        self.assertIn("20-583%20", court["mainDocument"])

    def test_ownership_stays_dated_and_attributed(self):
        self.assertTrue(DATA["docket"]["companyDescription"].startswith("HemoSonics LLC reported"))
        self.assertIs(DATA["docket"]["directParentNotStated"], True)
        self.assertIs(DATA["currentOrDirectOwnershipFromCourtNotInferred"], True)

    def test_gazette_is_a_party_list_not_an_ownership_chain(self):
        gazette = DATA["gazette"]
        self.assertEqual((gazette["number"], gazette["requestedDate"], gazette["publicationDate"]),
                         ("IPR2021-00293", "2020-12-14", "2021-02-16"))
        self.assertEqual(len(set(gazette["entitiesNamedOnPetitionerSide"])), 6)
        self.assertIs(gazette["cannotEstablishOwnershipOrder"], True)

    def test_immutable_sources_match_while_docket_html_may_vary(self):
        pins = DATA["pins"]
        self.assertEqual(len(pins), 6)
        for filename in pins:
            self.assertRegex(pins[filename], r"^[a-f0-9]{64}$")
        for source in ("court", "gazette"):
            suffix = "pdf" if source == "court" else "html"
            self.assertEqual(pins[f"{source}-a.{suffix}"], pins[f"{source}-b.{suffix}"])
        self.assertNotEqual(pins["docket-a.html"], pins["docket-b.html"])

    def test_wrong_bytes_cannot_generate_receipt(self):
        with tempfile.TemporaryDirectory() as td:
            for filename in DATA["pins"]:
                (Path(td) / filename).write_bytes(b"not the archived source")
            result = subprocess.run([sys.executable, str(HERE / "replay.py"), td],
                                    capture_output=True, check=False)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(result.stdout, b"")
            self.assertIn(b"Digest mismatch", result.stderr)

    @unittest.skipUnless(os.environ.get("HEMOSONICS_CAPTURE_DIR"), "local original captures not supplied")
    def test_original_capture_replay_matches_pinned_receipt(self):
        output = subprocess.check_output([sys.executable, str(HERE / "replay.py"),
                                         os.environ["HEMOSONICS_CAPTURE_DIR"]])
        self.assertEqual(output, RECEIPT.read_bytes())


if __name__ == "__main__":
    unittest.main()
