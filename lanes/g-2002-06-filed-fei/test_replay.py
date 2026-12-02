import csv
from io import StringIO
import json
from pathlib import Path
import unittest

from replay import (
    ANCHOR, COHORT, COUNTERS, EXPECTED_YEARS, MEMBER, classify, encode, filed_anchors,
    member_bytes, parse_date, screen,
)

HERE = Path(__file__).resolve().parent


def fixture(rows):
    out = StringIO(newline="")
    w = csv.writer(out)
    w.writerow(["ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID", "MFG_FIRM_FEI_NUM",
                "LGL_NAME", "REFUSAL_DATE", "LINE1_ADRS"])
    w.writerows(rows)
    return out.getvalue().encode("latin-1")


class OriginalArchiveScreen(unittest.TestCase):
    def test_exact_pairs_and_negative_identity_variants_are_separate(self):
        fei = "2245451"
        name = COHORT[fei][0]
        values = [(fei, " " + name.lower() + " "), (fei, "Nomé de contrôle"),
                  ("9999", name), ("", name), ("9999", name[:-1])]
        rows = [("entry", 1, i, "", f, n, "1-Feb-05", "not part of matching or output")
                for i, (f, n) in enumerate(values, 1)]
        total, results, keys, _, _ = screen(fixture(rows))
        self.assertEqual(total[2005], keys)
        self.assertEqual(keys, 5)
        self.assertEqual(results[fei][2005], dict.fromkeys(COUNTERS, 1))
        self.assertEqual(results["3001573851"][2005], dict.fromkeys(COUNTERS, 0))
        self.assertNotIn("Nomé", str(results))
        self.assertIsNone(classify("9999", name[:-1], fei, name))
        self.assertEqual(classify("0", name, fei, name), "same_name_no_usable_fei")

    def test_bad_archive_key_header_or_date_fails_closed(self):
        row = ("entry", 1, 1, "", "000", "title", "1-Feb-05", "")
        with self.assertRaisesRegex(ValueError, "duplicate original"):
            screen(fixture([row, row]))
        with self.assertRaisesRegex(ValueError, "CSV columns"):
            screen(b"MFG_FIRM_FEI_NUM,LGL_NAME\r\n")
        for value in ("31-Feb-05", "1-Feb-07", "2005-02-01"):
            with self.subTest(value=value), self.assertRaises(ValueError):
                parse_date(value)

    def test_original_and_later_filed_bytes_must_match(self):
        with self.assertRaisesRegex(ValueError, "archive bytes did not match"):
            member_bytes(b"not the official FDA ZIP")
        anchor = ANCHOR.read_bytes()
        self.assertEqual([x["fei"] for x in filed_anchors(anchor)], list(COHORT))
        self.assertEqual([x["filed_address_logical_record_with_header"] for x in filed_anchors(anchor)], [71, 29207])
        with self.assertRaisesRegex(ValueError, "identity receipt did not match"):
            filed_anchors(anchor + b" ")

    def test_frozen_receipt_has_no_raw_or_new_refusal_observations(self):
        raw = (HERE / "receipt.json").read_bytes()
        result = json.loads(raw)
        self.assertEqual(encode(result), raw)
        self.assertEqual(result["archive"]["member"], MEMBER)
        self.assertEqual(result["source_lines_by_refusal_year"], {str(k): v for k, v in EXPECTED_YEARS.items()})
        self.assertEqual(result["unique_source_lines"], 91411)
        self.assertIsNone(result["scope"]["country_filter"])
        self.assertEqual(result["new_refusal_records"], 0)
        for t in result["target_results"]:
            self.assertEqual(set(t), {"fei", "name_as_filed", "address_country_as_filed",
                "filed_address_logical_record_with_header", "address_type_as_filed", "results_by_refusal_year",
                "historical_address_join"})
            self.assertEqual(t["historical_address_join"], "not_evaluated_no_exact_pair")
            self.assertEqual(list(t["results_by_refusal_year"]), [str(y) for y in EXPECTED_YEARS])
            for results in t["results_by_refusal_year"].values():
                self.assertEqual(results, dict.fromkeys(COUNTERS, 0))


if __name__ == "__main__":
    unittest.main()
