from collections import defaultdict
from copy import deepcopy
import json
import os
from pathlib import Path
import unittest

from replay import correlate, replay, TARGETS


class ListingApplicationRole(unittest.TestCase):
    def fixture(self):
        samples = [(f"lid{n}", f"fid{n}", f"K{n}", 2+n) for n in range(3)]
        codes = defaultdict(list, {f"fid{n}": [("QFR", 22+n)] for n in range(3)})
        names = defaultdict(list, {f"fid{n}": [(f"label{n}", 32+n)] for n in range(3)})
        roles = defaultdict(list, {f"lid{n}": [("5", 42+n)] for n in range(3)})
        d = [{"id": k, "fei": "3014240198", "facilityRecord": "fda-facility-3014240198", "code": "QFR",
              "application": f"K{n}", "label": f"label{n}", "occurrences": 1,
              "reportedRoles": ["Manufacture Medical Device"]} for n, k in enumerate(TARGETS)]
        parity = {key: ("exact-tuple-matched", 1, 1) for key in TARGETS}
        decisions = {f"K{n}": {"pathway": "510(k)", "code": "QFR", "date": "2022-01-01"} for n in range(3)}
        return samples, codes, names, roles, d, parity, decisions

    def test_saved_receipt_only_public_administrative_fields(self):
        receipt = json.loads((Path(__file__).parent / "receipt.json").read_text())
        self.assertEqual(receipt["counts"], {"filingRelationships": 3, "applicationReferences": 3,
            "prior510kPeers": 2, "priorDeNovoPeers": 1, "roleOccurrences": 3, "nameOccurrences": 3,
            "newStandaloneInstruments": 0})
        self.assertEqual({x["existingDirectoryId"] for x in receipt["rows"]}, set(TARGETS))
        for x in receipt["rows"]:
            self.assertEqual(set(x), {"existingDirectoryId", "filingLogicalRecord", "nameLogicalRecord",
                "codeLogicalRecord", "roleLogicalRecord", "reportedEstablishmentTypeId",
                "applicationAsFiled", "decisionReference", "instrumentIdentityAdmitted"})
            self.assertFalse(x["instrumentIdentityAdmitted"])
            self.assertEqual(x["reportedEstablishmentTypeId"], "5")
            self.assertEqual(x["decisionReference"]["code"], "QFR")
        paths = os.environ.get("HEMOSONICS_FDA_ORIGINALS")
        if paths:
            for folder in paths.split(os.pathsep):
                self.assertEqual(replay(Path(folder)), receipt)

    def test_exact_join_does_not_emit_any_label(self):
        report = correlate(*self.fixture())
        self.assertEqual(len(report), 3)
        self.assertNotIn("label", json.dumps(report).lower())

    def test_wrong_type_wrong_decision_and_nonmatching_name_fail_closed(self):
        original = self.fixture()
        for index, key, value in [(1, "fid0", [("JPA", 22)]), (2, "fid0", [("Label0", 32)]),
                                  (3, "lid0", [("7", 42)]), (5, TARGETS[0], ("held", 1, 1)),
                                  (6, "K0", {"code": "GGN"})]:
            problem = deepcopy(original)
            problem[index][key] = value
            with self.assertRaises(ValueError):
                correlate(*problem)

    def test_duplicates_and_wrong_facility_id_cannot_open_same_reference(self):
        original = self.fixture()
        for index, key, value in [(2, "fid0", [("label0", 32), ("label0", 33)]),
                                  (3, "lid0", [("5", 42), ("5", 43)])]:
            problem = deepcopy(original)
            problem[index][key] = value
            with self.assertRaises(ValueError):
                correlate(*problem)
        original[4][0]["facilityRecord"] = "fda-facility-wrong"
        with self.assertRaises(ValueError):
            correlate(*original)
