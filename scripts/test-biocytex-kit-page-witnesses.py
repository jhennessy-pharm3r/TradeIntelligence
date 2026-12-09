import copy
import importlib.util
import pathlib
import unittest

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("kit_followup", HERE / "capture-biocytex-kit-page-witnesses.py")
k = importlib.util.module_from_spec(spec)
spec.loader.exec_module(k)

class Tests(unittest.TestCase):
    def test_exact_remaining_kit_cohort_and_alias(self):
        q = k.request()
        self.assertEqual(len(q["documents"]), 15)
        self.assertEqual(len({d["expectedSha256"] for d in q["documents"]}), 15)
        self.assertEqual(len({ref for d in q["documents"] for ref in d["refs"]}), 12)
        groups = [g for g in q["priorUrlGroups"] if len(g["priorMatchingUrls"]) == 2]
        self.assertEqual(len(groups), 1)
        self.assertTrue(all("CP010" in url for url in groups[0]["priorMatchingUrls"]))
        self.assertFalse(any(d["previousContextReview"] for d in q["documents"]))
        previous = k.w.m.load_pin(q["priorReceipt"])
        self.assertFalse({d["expectedSha256"] for d in q["documents"]} & {d["expectedSha256"] for d in previous["rows"]})

    def test_alias_disagreement_refused(self):
        q = k.request()
        ledger = k.w.m.load_pin(q["reviewLedger"])
        prior = k.w.m.load_pin(q["priorReceipt"])
        changed = copy.deepcopy(ledger)
        row = next(r for r in changed["rows"] if "EN_package_insert_HUMAN_IgG" in r["url"])
        row["refs"] = ["unrelated-ref"]
        with self.assertRaises(ValueError):
            k.select(changed, prior)

    def test_extended_vocabulary_is_page_locator_only(self):
        result = k.w.page_witnesses("REF: CP010\nReagents\nRabbit IgG, serum, sodium azide\n\fSample plasma, porcine material, barbital\n\f", 2, ["CP010"])
        self.assertEqual(result["termPageCandidates"]["rabbit"], [1])
        self.assertEqual(result["termPageCandidates"]["barbital"], [2])
        self.assertEqual(result["termPageCandidates"]["porcine"], [2])
        self.assertNotIn("Rabbit IgG, serum", str(result))
        self.assertNotIn("supplied-component", str(result))

if __name__ == "__main__":
    unittest.main()
