import csv
from hashlib import sha256
from io import StringIO
import json
from pathlib import Path
import unittest

from replay import (
    CONTROL_DATE, CONTROL_ID, CONTROL_LINE, CONTROL_ROW, EXPECTED_MONTHS, EXPECTED_YEARS, MEMBER,
    action_date, checked_pairs, encode, original_member, parse, shared, verified_scope,
)


def fixture(rows):
    stream = StringIO(newline="")
    writer = csv.writer(stream)
    writer.writerow([*shared.KEY_FIELDS, *shared.SCREEN_FIELDS, shared.DATE_FIELD, "LINE1_ADRS"])
    writer.writerows(rows)
    return stream.getvalue().encode()


class FixedArchive(unittest.TestCase):
    def setUp(self):
        self.row = ("entry", "reference", "line", "", "9999", "Unrelated", "15-Feb-24", "excluded address")
        self.control = dict(dataRecord=1, physicalLine=2, date="2024-02-15", fei="9999", name="Unrelated",
                            id="fda-refusal-line-" + sha256(b"entry|reference|line||2024-02-15").hexdigest()[:20])

    def test_exact_independent_control_matches_full_key_date_fei_name_and_locator(self):
        years, checks, count, duplicates, lo, hi, months, control = parse(fixture([self.row]), self.control)
        self.assertEqual((count, duplicates, lo.isoformat(), hi.isoformat(), control),
                         (1, 0, "2024-02-15", "2024-02-15", True))
        self.assertEqual(months, {"2024-02": 1})
        self.assertEqual(years[2024]["source_rows"], 1)
        checked_pairs(checks)
        for key in ("id", "date", "fei", "name", "physicalLine"):
            with self.subTest(key=key), self.assertRaisesRegex(ValueError, "positive control"):
                parse(fixture([self.row]), {**self.control, key: "wrong"})
        self.assertFalse(parse(fixture([self.row]), {**self.control, "dataRecord": 2})[-1])

    def test_exact_and_variant_candidates_are_counted_but_fail_public_replay(self):
        fei = "2245451"
        name = shared.COHORT[fei][0]
        inputs = [(fei, name.lower()), (fei, "Other"), ("8888", name), ("0", name),
                  ("", ""), ("X", "Other")]
        rows = [("entry", "reference", str(i), "", f, n, "1-Mar-25", "excluded address")
                for i, (f, n) in enumerate(inputs, 1)]
        years, checks, _, _, _, _, _, _ = parse(fixture(rows), {**self.control, "dataRecord": 999})
        self.assertEqual(checks[fei][2025], dict.fromkeys(shared.COUNTERS, 1))
        self.assertEqual(checks["3001573851"][2025], dict.fromkeys(shared.COUNTERS, 0))
        self.assertEqual(years[2025],
                         dict(source_rows=6, zero_fei=1, blank_fei=1, other_unusable_fei=1, blank_name=1))
        with self.assertRaisesRegex(ValueError, "independent review"):
            checked_pairs(checks)

    def test_wrong_archive_schema_duplicates_and_after_cutoff_fail(self):
        with self.assertRaisesRegex(ValueError, "previously acquired"):
            original_member(b"not the verified vintage")
        with self.assertRaisesRegex(ValueError, "Duplicate source keys"):
            parse(fixture([self.row, self.row]), self.control)
        with self.assertRaisesRegex(ValueError, "CSV columns"):
            parse(b"LGL_NAME,REFUSAL_DATE\r\n", self.control)
        for bad in ("1-Jan-24", "24-Oct-26", "1-Nov-26", "2024-01-03", "29-Feb-25", "1-Jan-27"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                action_date(bad)
        self.assertEqual(action_date(" 23-Oct-26 ").isoformat(), "2026-10-23")

    def test_frozen_receipt_exact_grain_and_no_raw_control_or_new_findings(self):
        raw = Path(__file__).with_name("receipt.json").read_bytes()
        r = json.loads(raw)
        self.assertEqual(encode(r), raw)
        self.assertEqual(r["archive"]["member"], MEMBER)
        self.assertEqual((r["archive"]["earliest_refusal_date"], r["archive"]["latest_refusal_date"]),
                         ("2024-01-02", "2026-10-23"))
        self.assertEqual([r[k] for k in ("source_rows", "unique_source_line_keys", "duplicate_source_keys",
                         "unusable_fei_rows", "new_refusal_records")], [103953, 103953, 0, 0, 0])
        self.assertIsNone(r["scope"]["country_filter"])
        self.assertEqual({int(y): row["source_rows"] for y, row in r["field_coverage_by_refusal_year"].items()},
                         EXPECTED_YEARS)
        self.assertEqual(r["source_rows_by_refusal_month"], {
            f"{y}-{month:02d}": n for y, counts in EXPECTED_MONTHS.items() for month, n in enumerate(counts, 1)})
        self.assertNotIn("2026-11", r["source_rows_by_refusal_month"])
        self.assertEqual((len(r["source_rows_by_refusal_month"]), sum(r["source_rows_by_refusal_month"].values())),
                         (34, 103953))
        anchors, _ = verified_scope()
        for t, a in zip(r["target_results"], anchors, strict=True):
            self.assertEqual({k: t[k] for k in a}, a)
            self.assertEqual(t["historical_address_join"], "not_evaluated_no_exact_pair")
            self.assertEqual(set(t["results_by_refusal_year"]), {"2024", "2025", "2026"})
            for year in t["results_by_refusal_year"].values():
                self.assertEqual(year, dict.fromkeys(shared.COUNTERS, 0))
        c = r["control_only"]
        self.assertEqual(set(c), {"existing_observation_id", "refusal_date", "data_row", "physical_line_at_end",
                                 "earlier_receipt_sha256", "separate_from_cohort", "readmitted"})
        self.assertEqual((c["existing_observation_id"], c["refusal_date"], c["data_row"], c["physical_line_at_end"]),
                         (CONTROL_ID, CONTROL_DATE, CONTROL_ROW, CONTROL_LINE))
        self.assertTrue(c["separate_from_cohort"])
        self.assertFalse(c["readmitted"])
        self.assertNotIn(b"Southern Cross Road", raw)
        self.assertNotIn(b"ENTRY_NUM", raw)
        release = json.loads((Path(__file__).resolve().parents[2] / "public/data/release.json").read_bytes())
        existing = [x for x in release["claims"] if x["id"] == CONTROL_ID]
        self.assertEqual(len(existing), 1)
        self.assertEqual(existing[0]["grain"], "FDA refusal line")
        self.assertIn(f"{MEMBER}, data row {CONTROL_ROW} (line {CONTROL_LINE} at end of record)", existing[0]["locator"])


if __name__ == "__main__":
    unittest.main()
