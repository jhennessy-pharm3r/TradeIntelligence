from copy import deepcopy
import json
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
import unittest

from replay import austria, gleif, normalize_name, replay

R = Path(__file__).with_name("receipt.json")
LEI = "213800BDV5XSCZ6DU571"
DESCRIPTION = """<main id="mainContent"><h1>Stago Österreich GmbH</h1>
<section id="organisationsdaten">
<dt>Firmenbuchnummer</dt><dd>365418f</dd><dt>Status</dt><dd>Eingetragen</dd>
<dt>Rechtsform</dt><dd>Gesellschaft mit beschränkter Haftung</dd>
<dt>Eintragungsdatum</dt><dd>20.07.2011</dd><dt>Adresse</dt><dd>NEVER ADDRESS</dd>
</section><section id="personen">
<details><h3>Geschäftsführer/in</h3><li><p>NO PRIVATE OFFICER</p></li></details>
<details><h3>Gesellschafter/in</h3><li><p>Diagnostica Stago Luxembourg S.á r.l.</p>
<p>Eingetragen am 03.02.2016</p><p>NEVER FINANCIAL VALUE</p></li></details></section></main>"""


def gleif_case():
    data = {"id": LEI, "attributes": {"lei": LEI, "entity": {
        "registeredAs": "B199193", "registeredAt": {"id": "RA000432"},
        "jurisdiction": "LU", "legalName": {"name": "DIAGNOSTICA STAGO LUXEMBOURG S.À R.L."},
        "creationDate": "2015-08-11T00:00:00Z", "status": "ACTIVE",
        "legalAddress": "NEVER ADDRESS",
    }, "registration": {"status": "ISSUED"}}}
    base = {"meta": {"goldenCopy": {"publishDate": "2026-12-04T08:00:00Z"}}}
    a = deepcopy(base)
    a["data"] = deepcopy(data)
    b = deepcopy(base)
    b["data"] = [deepcopy(data)]
    b["meta"]["pagination"] = {"total": 1, "currentPage": 1, "lastPage": 1}
    return a, deepcopy(b), deepcopy(b)


class Tests(unittest.TestCase):
    def test_evi_exact_company_and_shareholder_scope(self):
        data = austria(DESCRIPTION)
        self.assertEqual(data["entity"]["entityEntryDate"], "2011-07-20")
        self.assertEqual(data["relationship"]["roleEntryDate"], "2016-02-03")
        self.assertEqual(data["relationship"]["sourceRows"], 1)
        for token in ("PRIVATE", "ADDRESS", "FINANCIAL", "Geschäftsführer"):
            self.assertNotIn(token, json.dumps(data))

    def test_evi_distinct_exact_key_role_and_date(self):
        for old, new in (("365418f", "365418g"), ("Gesellschafter/in", "Aufsichtsrat"),
                         ("03.02.2016", "04.02.2016"), ("20.07.2011", "03.02.2016"),
                         ("Stago Österreich GmbH", "Neighbor GmbH")):
            with self.subTest(old=old), self.assertRaises(ValueError):
                austria(DESCRIPTION.replace(old, new))

    def test_legal_name_accent_only_not_token_alias(self):
        self.assertEqual(normalize_name("Diagnostica Stago Luxembourg S.á r.l."),
                         normalize_name("DIAGNOSTICA STAGO LUXEMBOURG S.À R.L."))
        self.assertNotEqual(normalize_name("Stago Luxembourg S.á r.l."),
                            normalize_name("DIAGNOSTICA STAGO LUXEMBOURG S.À R.L."))

    def test_reverse_checks_total_scope_and_same_row(self):
        pages = gleif_case()
        self.assertEqual(gleif(*pages)["id"], "B199193")
        pages[1]["meta"]["pagination"]["total"] = 2
        with self.assertRaisesRegex(ValueError, "single exact"):
            gleif(*pages)
        pages = gleif_case()
        pages[2]["data"][0]["attributes"]["entity"]["registeredAs"] = "B199192"
        with self.assertRaisesRegex(ValueError, "Luxembourg registered key"):
            gleif(*pages)
        pages = gleif_case()
        pages[2]["data"][0]["attributes"]["registration"]["status"] = "LAPSED"
        with self.assertRaisesRegex(ValueError, "projection differences"):
            gleif(*pages)

    def test_receipt_counts_non_additive_and_closed_claims(self):
        out = json.loads(R.read_text())
        d = out["disposition"]
        self.assertEqual([d["austrianExactProfiles"], d["luxembourgExactLevel1Identities"]], [1, 1])
        self.assertEqual(d["crossCheckedSelectorsForSameLuxembourgIdentity"], 3)
        self.assertEqual(d["runtimeAdmissions"], 0)
        self.assertIn("not shown", d["reverseAustriaRelationshipInLuEvidence"])
        f = out["luxembourgOfficialHistoricalFiling"]
        self.assertEqual([f[k] for k in ("deedDate", "filedDate", "gazetteIssueDate")],
                         ["2015-07-24", "2015-08-11", "2015-10-01"])
        self.assertEqual(f["foundingSubscriber"]["roleAsShown"], "Subscriber")
        self.assertNotIn("address", json.dumps(out).lower())

    def test_changed_original_fails_without_data_output(self):
        with TemporaryDirectory() as tmp:
            d = Path(tmp)
            (d / "austria_evi.html").write_text(DESCRIPTION)
            with self.assertRaisesRegex(ValueError, "publisher byte drift"):
                replay(d)

    @unittest.skipUnless(os.getenv("STAGO_AT_LU_ORIGINALS") and shutil.which("pdftotext"), "local pinned originals and pdftotext")
    def test_exact_originals_replay(self):
        got = json.dumps(replay(Path(os.environ["STAGO_AT_LU_ORIGINALS"])), ensure_ascii=False, indent=2) + "\n"
        self.assertEqual(got.encode(), R.read_bytes())


if __name__ == "__main__":
    unittest.main()
