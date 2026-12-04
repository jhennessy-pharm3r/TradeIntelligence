import json
import os
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from replay import COMPANY, FIELDS, HERE, LICENCE, NAME, PACKAGE_ID, RESOURCES, catalogue, endpoint, filing, replay

RECEIPT = json.loads((HERE / "receipt.json").read_text())
YEAR = "2024"


def filing_fixture():
    wanted = next(r for r in RECEIPT["filingIndex"] if r["resourceYearLabel"] == YEAR)
    return {"success": True, "result": {
        "filters": {"company_num": COMPANY}, "resource_id": RESOURCES[YEAR][0],
        "total": 1, "total_was_estimated": False,
        "fields": [{"id": k, "type": v} for k, v in FIELDS.items()],
        "records": [{"company_num": COMPANY, "company_name": NAME, "submission_num": RESOURCES[YEAR][1],
                     "submissions_accounts_to_date": wanted["accountsToAsSupplied"],
                     "submission_eff_date": wanted["submissionEffectiveAsSupplied"],
                     "submission_rec_date": wanted["submissionReceivedAsSupplied"]}],
    }}


class FilingChronologyTests(unittest.TestCase):
    def test_exact_original_pairs(self):
        paths = os.environ.get("CRO_FILING_ORIGINALS")
        if not paths:
            self.skipTest("retained capture pairs not supplied")
        a, b = map(Path, paths.split(os.pathsep))
        self.assertEqual(replay(a), RECEIPT)
        self.assertEqual(replay(b), RECEIPT)
        for p in RECEIPT["originals"]:
            f = p["captureFile"]
            self.assertEqual((a / f).read_bytes(), (b / f).read_bytes())

    def test_scope_and_clocks_not_pdf_or_ownership(self):
        self.assertEqual(filing(filing_fixture(), YEAR), RECEIPT["filingIndex"][-1])
        self.assertTrue(all(x["accountsToAsSupplied"] != x["submissionEffectiveAsSupplied"] !=
                            x["submissionReceivedAsSupplied"] for x in RECEIPT["filingIndex"]))
        self.assertEqual(RECEIPT["coverage"]["accountBodiesVerified"], 0)
        self.assertEqual(RECEIPT["coverage"]["ownershipOrOperationsClaimsAdded"], 0)
        for resource, _ in RESOURCES.values():
            q = parse_qs(urlsplit(endpoint(resource)).query)
            self.assertEqual(q["filters"], ['{"company_num":"482053"}'])
            self.assertEqual(q["fields"], [",".join(FIELDS)])
            self.assertNotIn("file_name", q["fields"][0])

    def test_exact_key_bad_dates_and_new_fields_fail(self):
        for field, value in (("company_num", "482054"), ("company_name", "TCOAG COMPANY"),
                             ("submission_num", "SR0000000"), ("submissions_accounts_to_date", "2023-12-31T00:00:00"),
                             ("submission_rec_date", "2024-10-10T00:00:00"), ("submission_eff_date", "2025-09-30T00:00:00Z"),
                             ("file_name", "SYNTHETIC-NOT-ADMITTED")):
            env = filing_fixture()
            env["result"]["records"][0][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                filing(env, YEAR)

    def test_duplicate_or_partial_corpus_and_bad_resources_fail(self):
        for field, value in (("total", 2), ("total_was_estimated", True), ("records", []),
                             ("filters", {"company_num": "482054"}), ("resource_id", RESOURCES["2022"][0])):
            env = filing_fixture()
            env["result"][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                filing(env, YEAR)

    def test_publisher_linkage_and_licence(self):
        p = {"id": PACKAGE_ID, "name": "financial-statements", "license_id": "CC-BY-4.0",
             "license_url": LICENCE, "resources": [{"id": id_, "name": "Financial Statements " + y,
             "datastore_active": True} for y, (id_, _) in RESOURCES.items()]}
        env = {"success": True, "result": p}
        self.assertEqual(catalogue(env), {y: id_ for y, (id_, _) in RESOURCES.items()})
        p["resources"][0]["name"] = "Adjacent resource"
        with self.assertRaises(ValueError):
            catalogue(env)
        p["resources"][0]["name"] = "Financial Statements 2022"
        p["license_url"] = "https://creativecommons.org/licenses/by-nc/4.0/"
        with self.assertRaises(ValueError):
            catalogue(env)
