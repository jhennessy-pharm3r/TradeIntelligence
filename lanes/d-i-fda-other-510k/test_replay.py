from collections import Counter
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import ARCHIVE, build, checked, cohort, load_checked_decision_parser

KEY = "K012345"
ARCHIVE_ROW = dict(KNUMBER=KEY, APPLICANT="Applicant fixture", DEVICENAME="Name fixture",
                   DECISIONDATE="01/02/2003", DECISION="SESE", PRODUCTCODE="TEST",
                   TYPE="Traditional", CONTACT="Not projected")
CANDIDATE = {KEY: dict(applicant="Applicant fixture", device_name="Name fixture",
                        decision_date="2003-01-02", product_code="TEST")}


def fixture_cohort():
    entries = [{"type":"direct_applicant_name_review","record":{"k_number":f"K{i:06d}","product_code":p}}
               for i,p in enumerate(["JPA"]*8 + ["GGN"]*3 + ["OTHER"]*23, 1)]
    entries.append({"type":"direct_applicant_name_review","record":{"k_number":"DEN180017","product_code":"QFR"}})
    return entries


class ExactKScope(unittest.TestCase):
    def test_legacy_digest_guard_precedes_replay(self):
        with TemporaryDirectory() as d:
            p = Path(d)
            (p / ARCHIVE[0]).write_bytes(b"wrong archive")
            with self.assertRaisesRegex(ValueError, "Unreviewed original bytes"):
                checked(p, ARCHIVE)

    def test_exact_cohort_excludes_previous_groups_and_non_k(self):
        records = fixture_cohort()
        chosen = cohort(json.dumps({"records":records}))
        self.assertEqual(set(chosen), {f"K{i:06d}" for i in range(12,35)})
        for mutation in ("type", "duplicate", "non-k", "code"):
            new = fixture_cohort()
            if mutation == "type": new[0]["type"] = "not a direct row"
            elif mutation == "duplicate": new[1]["record"]["k_number"] = new[0]["record"]["k_number"]
            elif mutation == "non-k": new[-1]["record"]["k_number"] = "DEN180018"
            else: new[-2]["record"]["product_code"] = "JPA"
            with self.subTest(mutation=mutation), self.assertRaises(ValueError):
                cohort(json.dumps({"records":new}))

    def test_shared_exact_parser_selected_rows_and_fail_closed(self):
        parser = load_checked_decision_parser()
        result = parser.admit([dict(ARCHIVE_ROW,KNUMBER="K000001"),ARCHIVE_ROW], CANDIDATE)
        self.assertEqual([(r["kNumber"],r["recordNumber"]) for r in result], [(KEY,3)])
        self.assertNotIn("Not projected", json.dumps(result))
        for rows in [[], [ARCHIVE_ROW,ARCHIVE_ROW], [dict(ARCHIVE_ROW,PRODUCTCODE="WRONG")],
                     [dict(ARCHIVE_ROW,DECISIONDATE="01/03/2003")],
                     [dict(ARCHIVE_ROW,DECISION="NSE")], [dict(ARCHIVE_ROW,TYPE="Other")]]:
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                parser.admit(rows,CANDIDATE)

    @unittest.skipUnless(os.environ.get("FDA_OTHER_ORIGINALS"), "exact FDA and legacy originals not supplied")
    def test_exact_complete_archive_replay(self):
        output = build(Path(os.environ["FDA_OTHER_ORIGINALS"]))
        receipt = Path(__file__).with_name("receipt.json")
        self.assertEqual((json.dumps(output, ensure_ascii=False, indent=2)+"\n").encode(),receipt.read_bytes())
        observed = output["decisions"]
        self.assertEqual(len({r["kNumber"] for r in observed}),23)
        self.assertEqual(Counter(r["submissionType"] for r in observed),{"Traditional":14,"Special":9})
        self.assertTrue(all(r["decisionCode"] == "SESE" for r in observed))
        self.assertEqual(output["coverage"]["publishedToApp"],0)
