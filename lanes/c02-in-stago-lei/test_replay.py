import json
import os
from pathlib import Path
import unittest

from replay import CIN, COMPANY, HERE, LEI, RA, authority, project, replay, unique_object


class IndiaExactIdentifier(unittest.TestCase):
    def fixture(self):
        return {"data": {"type": "lei-records", "id": LEI, "attributes": {
            "lei": LEI, "entity": {"legalName": {"name": COMPANY}, "registeredAs": CIN,
                                    "registeredAt": {"id": RA}, "jurisdiction": "IN", "status": "ACTIVE",
                                    "creationDate": "2013-01-17T18:30:00Z",
                                    "legalAddress": "SYNTHETIC-NOT-PROJECTED"},
            "registration": {"validatedAs": CIN, "validatedAt": {"id": RA},
                             "corroborationLevel": "FULLY_CORROBORATED", "status": "ISSUED",
                             "initialRegistrationDate": "2025-07-15T09:53:42Z",
                             "lastUpdateDate": "2026-05-27T06:47:37Z"}}}}

    def test_minimal_output_separate_clocks(self):
        result = project(self.fixture())
        self.assertNotIn("SYNTHETIC", json.dumps(result))
        self.assertEqual(result["identity"]["cinAsRegisteredAndValidated"], CIN)
        self.assertEqual(list(result["clocks"].values()), ["2013-01-17T18:30:00Z",
                                                          "2025-07-15T09:53:42Z", "2026-05-27T06:47:37Z"])

    def test_exact_namespace_and_identifier_negative_controls(self):
        for field, invalid in (("validatedAs", "U33110DL2013FTC247474"),
                               ("validatedAt", {"id": "RA000395"}),
                               ("corroborationLevel", "PARTIALLY_CORROBORATED"),
                               ("status", "LAPSED")):
            fixture = self.fixture()
            fixture["data"]["attributes"]["registration"][field] = invalid
            with self.subTest(field=field), self.assertRaises(ValueError):
                project(fixture)
        fixture = self.fixture()
        fixture["data"]["id"] = LEI[:-1] + "4"
        with self.assertRaisesRegex(ValueError, "exact LEI"):
            project(fixture)

    def test_exact_dictionary_and_duplicate_json(self):
        seed = ("Registration Authority Code,Country Code,International name of Register,"
                "International name of organisation responsible for the Register\n")
        row = f"{RA},IN,Companies Register,Ministry of Corporate Affairs\n"
        self.assertEqual(authority((seed + row).encode())["code"], RA)
        for text in (seed + row + row, seed + row.replace("Companies Register", "Other")):
            with self.assertRaises(ValueError):
                authority(text.encode())
        with self.assertRaisesRegex(ValueError, "duplicate JSON"):
            json.loads('{"id":"a","id":"b"}', object_pairs_hook=unique_object)

    @unittest.skipUnless(os.getenv("STAGO_IN_GLEIF_ORIGINALS") and os.getenv("GLEIF_RA_V19_ORIGINAL"),
                         "private original pair and authority list not supplied")
    def test_originals_replay(self):
        root = Path(os.environ["STAGO_IN_GLEIF_ORIGINALS"])
        a, b = [root / sample / "lei.json" for sample in ("a", "b")]
        authorities = Path(os.environ["GLEIF_RA_V19_ORIGINAL"])
        receipt = json.loads((HERE / "receipt.json").read_text())
        self.assertEqual(a.read_bytes(), b.read_bytes())
        self.assertEqual(replay(a, authorities), receipt)
        self.assertEqual(replay(b, authorities), receipt)
