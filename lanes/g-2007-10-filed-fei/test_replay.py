import csv
from io import StringIO
import json
from pathlib import Path
import unittest

from replay import MEMBER, UNUSABLE_FEI, YEARS, action_date, encode, original_member, parse, shared


def fixture(rows):
    text = StringIO(newline="")
    writer = csv.writer(text)
    writer.writerow([*shared.KEY_FIELDS, *shared.SCREEN_FIELDS, shared.DATE_FIELD, "LINE1_ADRS"])
    writer.writerows(rows)
    return text.getvalue().encode()


class EarlyArchive(unittest.TestCase):
    def test_usability_and_full_pair_are_not_the_same(self):
        target, name = "2245451", shared.COHORT["2245451"][0]
        values = [(target, name.lower()), (target, "Unrelated Label"), ("9999", name),
                  ("0", name), ("", "Another unrelated name"), ("X", ""), ("8899", name[:-1])]
        rows = [("entry", 1, i, "", fei, label, "1-Feb-08", "excluded address")
                for i, (fei, label) in enumerate(values, 1)]
        totals, scopes, key_count, _, _, controls = parse(fixture(rows))
        self.assertEqual(key_count, 7)
        self.assertEqual(totals[2008], dict(source_rows=7, unusable_fei=3, zero_fei=1, blank_fei=1,
                                           other_unusable_fei=1, blank_name=1))
        self.assertEqual(scopes[target][2008], dict.fromkeys(shared.COUNTERS, 1))
        self.assertEqual(scopes["3001573851"][2008], dict.fromkeys(shared.COUNTERS, 0))
        self.assertNotIn("excluded address", str(controls))
        self.assertTrue(controls[0]["matches_any_screened_variant"])

    def test_bad_bytes_and_keys_are_not_zero(self):
        row = ("entry", 1, 1, "", "9999", "Unrelated", "1-Feb-08", "")
        with self.assertRaisesRegex(ValueError, "Expected exact reviewed"):
            original_member(b"not the FDA original")
        with self.assertRaisesRegex(ValueError, "duplicate"):
            parse(fixture([row, row]))
        with self.assertRaisesRegex(ValueError, "CSV columns"):
            parse(b"LGL_NAME,REFUSAL_DATE\r\n")
        for bad in ("1-Jan-06", "30-Feb-10", "2009-01-03", "1-Jan-11"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                action_date(bad)

    def test_original_receipt_pins_complete_and_missing_fei_controls_without_names(self):
        raw = Path(__file__).with_name("receipt.json").read_bytes()
        r = json.loads(raw)
        self.assertEqual(encode(r), raw)
        self.assertEqual(r["archive"]["member"], MEMBER)
        self.assertEqual(r["unique_source_lines"], 68110)
        self.assertEqual(r["new_refusal_records"], 0)
        self.assertIsNone(r["scope"]["country_filter"])
        by_year = {int(y): rows for y, rows in r["field_coverage_by_refusal_year"].items()}
        self.assertEqual({y: c["source_rows"] for y, c in by_year.items()}, YEARS)
        self.assertEqual({y: c["unusable_fei"] for y, c in by_year.items()}, UNUSABLE_FEI)
        self.assertEqual(r["field_coverage_totals"], dict(source_rows=68110, unusable_fei=456,
            zero_fei=455, blank_fei=1, other_unusable_fei=0, blank_name=0))
        controls = r["noncohort_structural_controls"]
        self.assertEqual([(c["data_row"],c["manufacturer_fei_usable"]) for c in controls],
                         [(1, True), (598, False), (68110, True)])
        for c in controls:
            self.assertTrue(c["manufacturer_name_nonblank"])
            self.assertFalse(c["matches_any_screened_variant"])
            self.assertEqual(set(c), {"data_row", "physical_line_at_end", "refusal_date",
                "manufacturer_fei_usable", "manufacturer_name_nonblank", "matches_any_screened_variant"})

    def test_exact_later_anchors_and_distinct_period_have_no_attributions(self):
        expected = shared.filed_anchors(shared.ANCHOR.read_bytes())
        r = json.loads(Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual([t["fei"] for t in r["target_results"]], ["2245451", "3001573851"])
        for row, identity in zip(r["target_results"], expected, strict=True):
            self.assertEqual({k: row[k] for k in identity}, identity)
            self.assertEqual(row["historical_address_join"], "not_evaluated_no_exact_pair")
            self.assertEqual(set(row["results_by_refusal_year"]), {str(year) for year in YEARS})
            for results in row["results_by_refusal_year"].values():
                self.assertEqual(results, dict.fromkeys(shared.COUNTERS, 0))
        self.assertTrue(set(YEARS).isdisjoint(shared.EXPECTED_YEARS))


if __name__ == "__main__":
    unittest.main()
