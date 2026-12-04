import copy
import json
import os
import tempfile
import zipfile
import unittest
from pathlib import Path

from replay import HERE, ROOT, INPUTS, Selected, compare, pinned, replay, selections

RECEIPT = json.loads((HERE / "receipt.json").read_text())


class OrdinaryListingProofTests(unittest.TestCase):
    def test_two_retained_archive_sets(self):
        paths = os.environ.get("FDA_ORDINARY_PINNED_ARCHIVES")
        if not paths:
            self.skipTest("retained FDA archives not supplied")
        a, b = map(Path, paths.split(os.pathsep))
        self.assertEqual(replay(a), RECEIPT)
        self.assertEqual(replay(b), RECEIPT)

    def test_outside_archive_vintage_fails_before_any_association(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)
            with zipfile.ZipFile(path / "Registration.zip", "w") as fake:
                fake.writestr("Registration.txt", "SYNTHETIC-UNPINNED-VINTAGE")
            with self.assertRaisesRegex(ValueError, "input SHA-256 differs from exact audit pin"):
                replay(path)

    def test_receipt_has_only_ids_not_literals_or_runtime_admissions(self):
        self.assertEqual(RECEIPT["grains"], {
            "reviewedFeis": 3, "reviewedListingRelationships": 23, "reviewedNameOccurrences": 34,
            "existingDirectoryTuples": 386, "exactNameOccurrenceMatches": 34, "heldNameOccurrences": 0,
            "existingDirectoryRowsWithOrdinaryProof": 34, "directoryRowsWithMultipleOrdinaryListings": 0,
            "directoryRowsOutsideThisProof": 352, "newProductOrRuntimeRecords": 0,
        })
        a, b, *_ = (json.loads(pinned(ROOT / p, digest)) for p, digest in INPUTS.items())
        selection = selections(a, b)
        got = RECEIPT["ordinaryAuditLinks"]
        self.assertEqual(len({x["existingDirectoryId"] for x in got}), 34)
        self.assertEqual({(x["fei"], x["registrationListingId"], x["fileId"], x["proprietaryNameId"])
                          for x in got}, {(s.fei, s.listing_id, s.file_id, s.name_id) for s in selection})
        for row, s in zip(got, selection):
            self.assertEqual(set(row), {"fei", "registrationListingId", "fileId", "proprietaryNameId",
                                        "archiveLocators", "state", "existingDirectoryId"})
            self.assertEqual(row["archiveLocators"], [s.listing_loc, s.code_loc, s.name_loc])

    def test_comparator_requires_exact_filing_tuple_and_parity_status(self):
        s = Selected("100", "11", "31", "71", 3, 4, "86", "71.0", "SYNTHETIC ORDINARY LABEL", 8)
        listing = {3: {"PREMARKET_SUBMISSION_NUMBER": "K123456"}}
        base = {"fei": "100", "label": "SYNTHETIC ORDINARY LABEL", "code": "JPA",
                "application": "K123456", "id": "synthetic-directory-row"}
        proof = [{"targetId": base["id"], "disposition": "exact-tuple-matched", "originalDistinctListingOccurrences": 1}]
        rows, _, _ = compare([s], listing, [base], proof)
        self.assertEqual(rows[0]["state"], "exact-filing-tuple-present")
        for field, wrong in (("fei", "101"), ("label", base["label"] + ".0"),
                             ("code", "JPB"), ("application", "K123457")):
            with self.subTest(field=field):
                rows, _, _ = compare([s], listing, [{**base, field: wrong}], proof)
                self.assertIsNone(rows[0]["existingDirectoryId"])
                self.assertEqual(rows[0]["state"], "held-no-exact-directory-tuple")
        rows, _, _ = compare([s], listing, [base, copy.deepcopy(base)], proof)
        self.assertEqual(rows[0]["state"], "held-ambiguous-directory-key")
        rows, _, _ = compare([s], listing, [base], [{**proof[0], "disposition": "held-label-not-exact"}])
        self.assertEqual(rows[0]["state"], "held-not-exact-in-directory-parity")
        with self.assertRaises(ValueError):
            compare([s], listing, [base], [{**proof[0], "originalDistinctListingOccurrences": 0}])
