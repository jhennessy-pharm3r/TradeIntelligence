from copy import deepcopy
import json
from pathlib import Path
import unittest

from reconcile import read_inputs, reconcile


class ListingCoverageBoundary(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.inputs = read_inputs()

    def test_reconstructs_checked_aggregate_receipt(self):
        expect = json.loads(Path(__file__).with_name("receipt.json").read_text())
        self.assertEqual(reconcile(**self.inputs), expect)

    def test_rejects_duplicate_directory_key_even_at_same_row_count(self):
        m = deepcopy(self.inputs)
        m["directory"]["rows"][0] = m["directory"]["rows"][1]
        with self.assertRaisesRegex(ValueError, "Repeated stable directory key"):
            reconcile(**m)

    def test_rejects_proof_bridge_locator_drift(self):
        m = deepcopy(self.inputs)
        m["runtimeBridge"]["links"][0][5][0] += 1
        with self.assertRaisesRegex(ValueError, "Runtime does not match proof"):
            reconcile(**m)

    def test_rejects_escalation_of_held_text_to_parity(self):
        m = deepcopy(self.inputs)
        row = next(r for r in m["parity"]["dispositionRows"] if r["disposition"] == "held-label-not-exact")
        row["disposition"] = "exact-tuple-matched"
        with self.assertRaisesRegex(ValueError, "Aggregate partition changed"):
            reconcile(**m)

    def test_rejects_excess_occurrence_assigned_to_ordinary_proof(self):
        m = deepcopy(self.inputs)
        m["parity"]["excessRawOccurrenceRows"][0]["targetId"] = m["proof"]["ordinaryAuditLinks"][0]["existingDirectoryId"]
        with self.assertRaisesRegex(ValueError, "Repeated occurrence keys drifted"):
            reconcile(**m)
