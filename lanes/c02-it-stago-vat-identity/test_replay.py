import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest

from replay import CODE, INVITED, LEGAL, official_vat, replay, scan, vat_checksum

RECEIPT = Path(__file__).with_name("receipt.json")
VIES = {"countryCode": "IT", "vatNumber": CODE, "name": LEGAL, "valid": True,
        "requestDate": "2026-12-04T15:09:21.696Z", "address": "PRIVATE-SENTINEL",
        "requestIdentifier": "NEVER-IN-RECEIPT"}


class Check(unittest.TestCase):
    def test_vies_exact_identity_validity_and_minimization(self):
        a = official_vat(VIES)
        self.assertEqual(a["namespace"], "IT-VAT")
        self.assertEqual((a["number"], a["legalNameAsReturned"]), (CODE, LEGAL))
        self.assertNotIn("PRIVATE-SENTINEL", str(a))
        self.assertNotIn("NEVER-IN-RECEIPT", str(a))
        self.assertTrue(vat_checksum(CODE))
        self.assertFalse(vat_checksum("11467381008"))

    def test_never_treat_invalid_wrong_or_fuzzy_status_as_match(self):
        for k, v in (("valid", False), ("valid", 1), ("countryCode", "PT"),
                     ("vatNumber", "11467381008"), ("name", "ITALIA STAGO"),
                     ("requestDate", "2026-12-04T15:09:21")):
            with self.subTest(k=k), self.assertRaises(ValueError):
                official_vat({**VIES, k: v})

    def test_scans_both_directions_same_row_not_raw_values(self):
        text = f"Heading\n{INVITED}    {CODE}    {CODE}  NEVER-MONEY\n\fExtra\n\f"
        out = scan(text, 2, (1, 2), INVITED, 2)
        self.assertEqual(out["exactNameRows"], 1)
        self.assertEqual(out["exactIdRows"], 1)
        self.assertEqual(out["identifierCellsInSameRow"], 2)
        self.assertNotIn("NEVER-MONEY", str(out))
        for bad in (text.replace("Extra", CODE), text.replace("Extra", LEGAL),
                    text.replace(CODE, "11467381008"),
                    text.replace(INVITED, "Neighbor") + "\n" + INVITED,
                    text.replace(f"{CODE}    {CODE}", CODE)):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                scan(bad, 2, (1, 2), INVITED, 2)

    def test_distinct_typed_namespaces_roles_and_date_limits(self):
        a = json.loads(RECEIPT.read_text())
        self.assertEqual(a["scope"], "Stago Italia administrative tax-identifier cross-check; no device admissions")
        s = a["selectedWitnesses"]
        self.assertEqual([r["namespace"] for r in s[0]["typedIdentifierCells"]], ["IT-VAT", "IT-CODICE-FISCALE"])
        self.assertEqual([r["typedIdentifierCells"][0]["namespace"] for r in s[1:]], ["IT-CODICE-FISCALE"] * 2)
        self.assertEqual([r.get("programYear") for r in s], [None, 2021, 2022])
        self.assertEqual(a["reconciliation"]["runtimeAdmissions"], 0)
        self.assertEqual(a["reconciliation"]["historicalPublisherAuthorities"], 2)

    def test_original_drift_is_held(self):
        with tempfile.TemporaryDirectory() as w:
            p = Path(w)
            (p / "ispra_contractor_invite.pdf").write_text("synthetic")
            with self.assertRaisesRegex(ValueError, "changed source"):
                replay(p)

    @unittest.skipUnless(os.getenv("STAGO_IT_VAT_ORIGINALS") and shutil.which("pdftotext"), "local pinned sources and pdftotext")
    def test_originals_byte_exact(self):
        result = replay(Path(os.environ["STAGO_IT_VAT_ORIGINALS"]))
        serialized = json.dumps(result, indent=2, ensure_ascii=False) + "\n"
        self.assertEqual(serialized.encode(), RECEIPT.read_bytes())


if __name__ == "__main__":
    unittest.main()
