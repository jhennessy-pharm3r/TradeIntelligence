"""Evidence invariants for the published replay receipt, plus optional archive replay."""
import json
import os
from pathlib import Path
import unittest

import replay

HERE = Path(__file__).resolve().parent
FROZEN = json.loads((HERE / "receipt.json").read_text())


class CohortTest(unittest.TestCase):
    def test_all_seven_filed_registration_keys_and_denominators_are_separate(self):
        weekly = FROZEN["weekly"]
        self.assertEqual({f["fei"]: f["registration_key"] for f in weekly["facilities"]}, replay.EXPECTED_FEI_KEYS)
        self.assertEqual(weekly["total_listing_links"], 288)
        self.assertEqual(weekly["distinct_file_ids"], 286)
        self.assertEqual(weekly["distinct_file_ids_shared_across_links"], 2)
        self.assertEqual(sum(f["total_links"] for f in weekly["facilities"]), 288)
        self.assertEqual(sum(weekly["coverage"].values()), 288)
        self.assertEqual(weekly["coverage"], {
            "admitted_new": 11, "mixed_jpa_outside_scope": 2,
            "other_classification_not_assessed": 261, "previously_admitted": 12,
            "sole_jpa_scope_unresolved": 2,
        })

    def test_exact_record_scope_and_labels_no_crosswalk(self):
        w = FROZEN["weekly"]
        rows = w["new_listings"]
        self.assertEqual(len(rows), 11)
        self.assertEqual({r["registration_key"] for r in rows}, {"79431", "117876"})
        self.assertEqual(len({r["listing_id"] for r in rows}), 11)
        self.assertEqual(len({r["file_id"] for r in rows}), 11)
        self.assertEqual(sum(len(r["labels"]) for r in rows), w["new_label_rows"])
        self.assertEqual(sum(r["other_label_rows_not_projected"] for r in rows), 6)
        for row in rows:
            t = (row["registration_key"], row["listing_id"], row["file_id"])
            self.assertEqual(set(row), {"fei", "registration_key", "listing_id", "file_id", "product_code",
                "listing_logical_record_including_header", "code_logical_record_including_header",
                "labels", "other_label_rows_not_projected"})
            self.assertEqual(row["product_code"], "JPA")
            self.assertEqual({x["name_as_filed"] for x in row["labels"]}, replay.REVIEWED[t])
            for label in row["labels"]:
                self.assertEqual(set(label), {"proprietary_name_id", "raw_file_id", "name_as_filed",
                    "logical_record_including_header"})
                self.assertEqual(label["raw_file_id"], row["file_id"] + ".0")
                self.assertGreater(label["logical_record_including_header"], 1)

    def test_unreviewed_mixed_missing_and_known_labels_are_not_guessed(self):
        chosen = next(iter(replay.REVIEWED))
        self.assertEqual(replay.status_for(chosen, {"JPA"}, {}), "admitted_new")
        self.assertEqual(replay.status_for(chosen, {"JPA", "ABC"}, {}), "mixed_jpa_outside_scope")
        self.assertEqual(replay.status_for(chosen, set(), {}), "unresolved_classification")
        self.assertEqual(replay.status_for(chosen, {"ABC"}, {}), "other_classification_not_assessed")
        self.assertEqual(replay.status_for(next(iter(replay.HELD_WEEKLY)), {"JPA"}, {}), "sole_jpa_scope_unresolved")
        with self.assertRaisesRegex(ValueError, "Unreviewed sole-JPA"):
            replay.status_for(("123", "456", "789"), {"JPA"}, {})

    def test_udi_discovery_partition_is_not_a_portfolio_or_registration_overlap(self):
        u = FROZEN["udi_comparator"]
        sets = [{*u[k]} for k in ["exact_previous_ordinals", "scope_unresolved_ordinals", "deliberately_excluded_ordinals"]]
        self.assertEqual(len(set.union(*sets)), sum(map(len, sets)))
        self.assertEqual(sum(map(len, sets)) + u["not_assessed"], 162)
        self.assertEqual(u["exact_previous_canonical"] + u["exact_previous_supplementary"], 17)
        self.assertEqual(u["admitted_by_this_batch"], 0)

    @unittest.skipUnless(os.getenv("FDA_COHORT_ARCHIVES") and os.getenv("IMPORTDEMO_EXACT_CHECKOUT"),
                         "original archive and frozen comparator required")
    def test_full_replay_when_originals_are_available(self):
        root = Path(os.getenv("FDA_COHORT_REPO", HERE.parents[1]))
        result = replay.build(root, Path(os.environ["IMPORTDEMO_EXACT_CHECKOUT"]),
                              Path(os.environ["FDA_COHORT_ARCHIVES"]), os.getenv("FDA_COHORT_SUFFIX", ""))
        self.assertEqual(result, FROZEN)


if __name__ == "__main__":
    unittest.main()
