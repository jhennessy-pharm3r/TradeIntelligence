from pathlib import Path
import json
import os
import unittest

from replay import CIK, HERE, ISSUER, project, replay, unique_object


class ExactSecCompany(unittest.TestCase):
    def setUp(self):
        self.receipt = json.loads((HERE / "receipt.json").read_text())
        rows = self.receipt["filings"]
        self.rows = {"cik": CIK, "name": ISSUER, "filings": {"files": [], "recent": {
            "accessionNumber": [r["accessionNumber"] for r in rows],
            "form": [r["form"] for r in rows],
            "filingDate": [r["filingDate"] for r in rows],
            "acceptanceDateTime": [r["acceptanceDateTimeAsSupplied"] for r in rows],
            "reportDate": [""] * len(rows),
        }}}

    @unittest.skipUnless(os.getenv("HEMOSONICS_EDGAR_ORIGINALS"), "private original pair not present")
    def test_exact_retained_pair_and_projection(self):
        a, b = (Path(part) / f"CIK{CIK}.json" for part in os.environ["HEMOSONICS_EDGAR_ORIGINALS"].split(":"))
        self.assertEqual(a.read_bytes(), b.read_bytes())
        self.assertEqual(replay(a), self.receipt)
        self.assertEqual(replay(b), self.receipt)

    def test_same_filing_day_and_different_utc_acceptance_are_preserved(self):
        proof = project(self.rows)
        self.assertEqual(proof["identity"]["conformedIssuerName"], ISSUER)
        self.assertEqual(proof["coverage"]["distinctFilingDates"], 4)
        entries = [r for r in proof["filings"] if r["filingDate"] == "2016-08-19"]
        self.assertEqual(len({row["accessionNumber"] for row in entries}), 2)
        unusual = next(r for r in proof["filings"] if r["accessionNumber"].endswith("-13-000001"))
        self.assertEqual(unusual["filingDate"], "2013-06-11")
        self.assertEqual(unusual["acceptanceDateTimeAsSupplied"], "2013-06-10T22:01:46.000Z")
        self.assertTrue(all(r["reportDate"] is None for r in proof["filings"]))

    def test_wrong_filer_and_extra_chunks_rejected(self):
        self.rows["name"] = "unrelated test issuer"
        with self.assertRaisesRegex(ValueError, "wrong exact EDGAR filer"):
            project(self.rows)
        self.rows["name"] = ISSUER
        self.rows["filings"]["files"] = [{"name": "test-only"}]
        with self.assertRaisesRegex(ValueError, "supplemental"):
            project(self.rows)

    def test_duplicate_wrong_filer_and_misaligned_accessions_rejected(self):
        values = self.rows["filings"]["recent"]
        old = values["accessionNumber"][1]
        values["accessionNumber"][1] = values["accessionNumber"][0]
        with self.assertRaisesRegex(ValueError, "duplicate accession"):
            project(self.rows)
        values["accessionNumber"][1] = "0001495399-16-000004"
        with self.assertRaisesRegex(ValueError, "wrong-filer"):
            project(self.rows)
        values["accessionNumber"][1] = old
        values["filingDate"].pop()
        with self.assertRaisesRegex(ValueError, "array denominator"):
            project(self.rows)

    def test_no_extra_fields_project_and_duplicate_json_rejected(self):
        self.rows["phone"] = "SYNTHETIC-NOT-PROJECTED"
        self.rows["filings"]["recent"]["primaryDocument"] = ["SYNTHETIC-NOT-PROJECTED"] * 5
        expected = {"accessionNumber", "form", "filingDate", "acceptanceDateTimeAsSupplied", "reportDate"}
        output = project(self.rows)
        self.assertTrue(all(set(r) == expected for r in output["filings"]))
        self.assertNotIn("SYNTHETIC-NOT-PROJECTED", json.dumps(output))
        with self.assertRaisesRegex(ValueError, "duplicate JSON"):
            json.loads('{"cik":"a","cik":"b"}', object_pairs_hook=unique_object)


if __name__ == "__main__":
    unittest.main()
