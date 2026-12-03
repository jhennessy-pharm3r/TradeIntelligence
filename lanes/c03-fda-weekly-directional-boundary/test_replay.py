from collections import Counter, defaultdict
import json
import os
from pathlib import Path
import unittest

from replay import HERE, consume_direction, get_pin, held_boundary_summary, load_reader, make_matrix, replay


class ModelTests(unittest.TestCase):
    def test_bare_file_overlap_cannot_promote_another_manufacturer_key(self):
        existing_file = "123"
        outside = {"manufacturer_report": {}, "importer_report": {("7", "2"): {existing_file, "124"}}}
        listing = defaultdict(Counter, {"9": Counter({existing_file: 1}), "7": Counter({"991": 1})})
        outcome, = held_boundary_summary(outside, {"1": "100", "2": "200"}, {existing_file}, Counter(), listing)
        self.assertEqual(outcome["importerReportRows"], 2)
        self.assertEqual(outcome["bothDirectionsAtPairFileGrain"], 0)
        self.assertEqual(outcome["bareFileIdsAlsoInReviewedExactPairs"], 1)
        self.assertEqual(outcome["listingRowsWithExactUnresolvedRegistrationKey"], 1)
        self.assertEqual(outcome["listingKeyFilePairsMatchingHeldReports"], 0)
        self.assertIsNone(outcome["unresolvedCounterpartyFei"])
        self.assertNotIn(existing_file, json.dumps(outcome))
        self.assertEqual(outcome["status"], "held_unresolved_counterparty_not_promoted")

    def test_reversed_roles_and_shared_file_do_not_join(self):
        source = {"manufacturer_report": {("1", "2"): {"123"}}, "importer_report": {("2", "1"): {"123"}}}
        pairs, files = make_matrix({"1": "100", "2": "200"}, source, {("100","200"): (1,0,0,1)})
        lookup = {(x["manufacturerFei"], x["importerFei"]): x for x in pairs}
        self.assertEqual(len(lookup), 4)
        self.assertEqual(lookup["100", "200"]["status"], "already_replayed_exact_pair")
        self.assertEqual(lookup["200", "100"]["status"], "new_scoped_directional_observation")
        self.assertEqual(lookup["100", "100"]["status"], "no_literal_match_in_either_replayed_file")
        self.assertTrue(all(not x["bothDirectionsAtPairFileGrain"] for x in pairs))
        self.assertEqual(files, {"123"})
        with self.assertRaisesRegex(ValueError, "did not reconcile"):
            make_matrix({"1": "100", "2": "200"}, source, {("100","200"): (1,1,1,1)})

    def test_duplicate_exact_pair_file_in_same_direction_fails_not_counts(self):
        class Fixture:
            @staticmethod
            def consume(directory, kind, visit):
                row = {"ESTABLISHMENT_REG_KEY": "1", "IMPORTER_REG_KEY": "2", "KEY_VAL": "123"}
                for loc in (3,4): visit(row, loc)
                return {"logicalDataRecords": 2}
        with self.assertRaisesRegex(ValueError, "repeated exact pair"):
            consume_direction(Fixture(), None, "manufacturer_report", {"1": "100", "2": "200"})

    def test_zero_only_allowed_inside_actual_direction_scan(self):
        class Fixture:
            @staticmethod
            def consume(directory, kind, visit):
                visit({"ESTABLISHMENT_REG_KEY": "3", "IMPORTER_REG_KEY": "4"}, 3)
                return {"logicalDataRecords": 2}
        with self.assertRaisesRegex(ValueError, "does not reconcile"):
            consume_direction(Fixture(), None, "manufacturer_report", {"1": "100", "2": "200"})


@unittest.skipUnless(os.getenv("C03_WEEKLY_ORIGINALS"), "Set C03_WEEKLY_ORIGINALS to exact local original archives")
class OriginalReplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.originals = Path(os.environ["C03_WEEKLY_ORIGINALS"])
        cls.result = replay(cls.originals, load_reader(),
                            *(json.loads(get_pin(k)) for k in ("identity", "baseline", "prior")))

    def test_exact_matrix_and_only_four_already_replayed_pairs(self):
        self.assertEqual(self.result, json.loads((HERE / "receipt.json").read_text()))
        self.assertEqual(len(self.result["pairMatrix"]), 49)
        self.assertEqual(self.result["pairMatrixStatusCounts"],
                         {"already_replayed_exact_pair": 4, "no_literal_match_in_either_replayed_file": 45})
        self.assertEqual(sum(m["manufacturerFei"] == m["importerFei"] and
                             m["status"] == "no_literal_match_in_either_replayed_file"
                             for m in self.result["pairMatrix"]), 7)
        self.assertEqual(self.result["wholeDirectionRowPartitions"]["importer_report"],
                         {"bothScopedKeys":147,"knownManufacturerKeyOnly":0,
                          "knownImporterKeyOnly":57,"neitherScopedKey":154688})

    def test_outside_boundary_does_not_borrow_role_or_keys(self):
        witness, = self.result["outsideMatrixHeldReporting"]
        self.assertEqual(witness["scopeEndpointFei"], "2245451")
        self.assertEqual(witness["importerReportRows"], 57)
        self.assertEqual(witness["distinctUnresolvedCounterpartyRegistrationKeys"], 1)
        self.assertEqual(witness["bareFileIdsAlsoInReviewedExactPairs"], 52)
        self.assertEqual(witness["exactCounterpartyRegistrationAddressRows"], 0)
        self.assertEqual(witness["listingRowsWithExactUnresolvedRegistrationKey"], 0)
        self.assertEqual(witness["listingKeyFilePairsMatchingHeldReports"], 0)
        self.assertIsNone(witness["unresolvedCounterpartyFei"])
        self.assertIsNone(self.result["independentShipmentsObserved"])
        for witness in self.result["heldHistoricalFeisNotSearchedAsExactRoleKeys"]:
            self.assertIsNone(witness["weeklyRoleKey"])
            self.assertIsNone(witness["manufacturerReportRows"])
            self.assertIsNone(witness["importerReportRows"])


if __name__ == "__main__":
    unittest.main()
