"""Positive frozen replay plus synthetic control mutations; no raw observations retained."""
import copy
import json
import unittest
from reconcile import ROOT, load_inputs, reconcile


class CoverageCheck(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = load_inputs()

    def run_mutation(self, edit, message):
        data = copy.deepcopy(self.data)
        edit(data)
        with self.assertRaisesRegex(ValueError, message):
            reconcile(**data)

    def test_result_and_disjoint_counts(self):
        result = reconcile(**self.data)
        self.assertEqual(result, json.loads((ROOT / "docs/audits/stago-archive-role-month-reconciliation-2026-12-04.json").read_text()))
        total = result["manufacturer_selected_projection"]
        self.assertEqual(total["listed_month_slots"], sum(total[k] for k in
                         ("positive_slots", "reviewed_no_match_slots", "unknown_archive_slots")))
        for metric in total:
            self.assertEqual(total[metric], sum(x[metric] for x in
                             result["selected_manufacturer_disjoint_weekly_anchor_split"].values()))
        self.assertTrue(all(s["weighted_archive_occurrences"] is None for s in result["outside_projection_strata"].values()))

    def test_dispatching_a_row_to_unreviewed_month_fails(self):
        self.run_mutation(lambda d:d["runtime"]["rows"][0].__setitem__(0,"2026-11"), "Out-of-cohort")

    def test_candidate_overlap_fails(self):
        self.run_mutation(lambda d:d["baseline"]["history"]["candidateFeis"][0].__setitem__(
            "fei", d["baseline"]["history"]["exactFeis"][0]["fei"]), "overlapped")

    def test_duplicate_group_fails(self):
        self.run_mutation(lambda d:d["runtime"]["rows"].append(d["runtime"]["rows"][0]), "duplicate group")

    def test_no_match_role_escalation_fails(self):
        self.run_mutation(lambda d:d["weekly"]["heldHistoricalFeisNotSearchedAsExactRoleKeys"][0].__setitem__(
            "importerReportRows", 0), "held roles must stay unknown")

    def test_weekly_package_date_is_pinned(self):
        self.run_mutation(lambda d:d["weekly"].__setitem__("memberPackagingDateUnzoned", "2026-12-07"),
                          "Wrong weekly archive package date")

    def test_duplicate_weekly_pair_fails_at_equal_row_count(self):
        self.run_mutation(lambda d:d["weekly"]["pairMatrix"].__setitem__(0,d["weekly"]["pairMatrix"][1]),
                          "Weekly exact directional pair matrix")

    def test_unique_pair_outside_seven_anchors_fails(self):
        self.run_mutation(lambda d:d["weekly"]["pairMatrix"][0].__setitem__(
            "importerFei", d["weekly"]["heldHistoricalFeisNotSearchedAsExactRoleKeys"][0]["historicalFei"]),
                          "Weekly exact directional pair matrix")

    def test_misweighted_occurrence_fails(self):
        def edit(d):
            d["runtime"]["rows"][0][-1] += 1
        self.run_mutation(edit, "Baseline per-FEI totals differ")
