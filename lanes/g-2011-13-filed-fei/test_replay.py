import csv
from io import StringIO
import json
from pathlib import Path
import unittest

from replay import (
    CONTROL_ID, CONTROL_LOCATOR, FILED, KINDS, MEMBER, SCOPE, action_date, build,
    encode, filed_scope, relation, scan_member,
)

HERE = Path(__file__).resolve().parent


def fixture(rows):
    out = StringIO(newline="")
    w = csv.writer(out)
    w.writerow(["ENTRY_NUM", "RFRNC_DOC_ID", "LINE_NUM", "LINE_SFX_ID", "MFG_FIRM_FEI_NUM",
                "LGL_NAME", "REFUSAL_DATE", "LINE1_ADRS"])
    w.writerows(rows)
    return out.getvalue().encode()


class Scope(unittest.TestCase):
    def test_exact_name_plus_fei_and_ambiguity_branches(self):
        fei = "3003943960"
        name = SCOPE[fei][0]
        rows = [("k", 1, i, "", f, n, "1-Feb-12", "withheld unrelated address")
                for i, (f, n) in enumerate((
                    (fei, " " + name.lower() + " "), (fei, name + " International"),
                    ("99999", name), ("", name), ("99999", name[:9]),
                ), start=1)]
        counts, matched, controls, _, _ = scan_member(fixture(rows))
        self.assertEqual(counts, {2011: 0, 2012: 5, 2013: 0})
        self.assertEqual(matched[fei]["2012"], dict.fromkeys(KINDS, 1))
        self.assertEqual(matched["3001573851"]["2012"], dict.fromkeys(KINDS, 0))
        self.assertFalse(controls)
        self.assertEqual(relation("0", name, fei, name), "same_name_no_usable_fei")
        self.assertNotIn("withheld", str(matched))

    def test_duplicate_key_and_bad_date_fail_closed(self):
        row = ("k", 1, 1, "", "9999", "Other", "1-Feb-12", "")
        with self.assertRaisesRegex(ValueError, "duplicated"):
            scan_member(fixture([row, row]))
        for bad in ("31-Feb-12", "1-Feb-14", "2012-02-01"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                action_date(bad)

    def test_pins_block_archive_and_filed_identity_drift(self):
        anchor = FILED.read_bytes()
        self.assertEqual([r["fei"] for r in filed_scope(anchor)], list(SCOPE))
        with self.assertRaisesRegex(ValueError, "identity receipt changed"):
            filed_scope(anchor + b" ")
        with self.assertRaisesRegex(ValueError, "ZIP byte length or digest"):
            build(b"not an original", anchor)

    def test_exact_receipt_keeps_original_control_out_of_new_cohort(self):
        raw = (HERE / "receipt.json").read_bytes()
        r = json.loads(raw)
        self.assertEqual(encode(r), raw)
        self.assertEqual(r["archive"]["member"], MEMBER)
        self.assertEqual(r["source_rows_by_refusal_year"], {"2011": 84752, "2012": 23413, "2013": 21474})
        self.assertEqual(r["source_rows_total"], r["unique_source_keys"])
        self.assertEqual(r["source_rows_total"], 129639)
        self.assertEqual(r["rejected_source_rows"], 0)
        self.assertFalse(r["control_only"]["readmitted"])
        self.assertEqual(r["new_refusal_observations"], 0)
        for row in r["target_results"]:
            self.assertEqual(row["historical_refusal_address_join"], "not_evaluated_no_exact_pair")
            self.assertEqual(set(row["report_rows_by_refusal_year"]), {"2011", "2012", "2013"})
            for year in row["report_rows_by_refusal_year"].values():
                self.assertEqual(year, dict.fromkeys(KINDS, 0))
        canonical = json.loads((HERE.parents[1] / "public" / "data" / "release.json").read_bytes())
        candidates = [c for c in canonical["claims"] if c["id"] == CONTROL_ID]
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0]["locator"], CONTROL_LOCATOR)
        self.assertNotIn(candidates[0]["originalId"], SCOPE)


if __name__ == "__main__":
    unittest.main()
