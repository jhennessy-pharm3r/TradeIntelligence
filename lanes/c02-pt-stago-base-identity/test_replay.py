import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest

from replay import (HEADER, HELD, PRIMARY, SOURCE_NAME, admin_notice, control, normalized_name,
                    reconcile_rows, replay, valid_nif)

RECEIPT = Path(__file__).with_name("receipt.json")
NOTICE = """AD 1158-2025 Stago Portugal, Unipessoal, Lda
NIF 509952976; Segundo Outorgante
deliberação do Conselho de Administração do primeiro outorgante,
em reunião de 03 de abril de 2025"""


def sample(key, name, awardee, authority=0):
    return (key, name, awardee, awardee, "MONEY-NOT-EXTRACTED", authority,
            "SECOND-MONEY-NOT-EXTRACTED", "Portugal", "PRT")


class PortugalTest(unittest.TestCase):
    def test_name_reverse_and_exact_keys_preserve_individual_role_counts(self):
        selected = [sample(HELD, "Stago Portugal,   Unipessoal, Lda ", 7), sample(PRIMARY, SOURCE_NAME, 331)]
        n, keys = reconcile_rows(iter([HEADER, sample("999999999", "NOT SELECTED", 33), *selected]))
        self.assertEqual(n, 3)
        self.assertEqual([keys[k]["sourceAwardeeCount"] for k in (PRIMARY, HELD)], [331, 7])
        self.assertEqual([keys[k]["worksheetRow"] for k in (PRIMARY, HELD)], [4, 3])
        self.assertNotIn("MONEY", str(keys))

    def test_name_similarity_cannot_merge_or_hide_wrong_key(self):
        self.assertEqual(normalized_name(" STAGO Portugal , Unipessoal,   Lda "), SOURCE_NAME)
        self.assertNotEqual(normalized_name("Stago Portugal Holdings, Unipessoal, Lda"), SOURCE_NAME)
        with self.assertRaisesRegex(ValueError, "sets differ"):
            reconcile_rows(iter([HEADER, sample(PRIMARY, SOURCE_NAME, 331), sample(HELD, "DIFFERENT", 7)]))
        with self.assertRaisesRegex(ValueError, "sets differ"):
            reconcile_rows(iter([HEADER, sample(PRIMARY, SOURCE_NAME, 331), sample(HELD, SOURCE_NAME, 7), sample(HELD, SOURCE_NAME, 7)]))
        self.assertTrue(valid_nif(PRIMARY) and valid_nif(HELD))
        self.assertFalse(valid_nif("509952977"))

    def test_party_role_date_and_historical_different_name(self):
        a = admin_notice(NOTICE)
        self.assertEqual(a["nif"], PRIMARY)
        self.assertEqual(a["roleAsPrinted"], "Segundo Outorgante")
        self.assertEqual(a["firstPartyBoardMeetingDate"], "2025-04-03")
        for before, after in (("Segundo", "Primeiro"), ("509952976", "506927288"), ("03 de abril", "04 de abril")):
            with self.subTest(before=before), self.assertRaises(ValueError):
                admin_notice(NOTICE.replace(before, after))
        older = control("CSP-COMERCIO Different historical label 506927288 NEVER-RETAIN-AMOUNT")
        self.assertEqual(older["nif"], HELD)
        self.assertNotIn("AMOUNT", str(older))
        with self.assertRaisesRegex(ValueError, "different historical"):
            control("STAGO PORTUGAL 506927288")

    def test_receipt_does_not_promote_collisions_trade_or_role_dates(self):
        v = json.loads(RECEIPT.read_text())
        self.assertEqual(v["coverage"]["sameNameRows"], v["coverage"]["exactKeyRows"])
        self.assertEqual(v["coverage"]["runtimeAdmissions"], 0)
        self.assertEqual(v["held"]["sourceAwardeeCount"], 7)
        self.assertEqual(v["corroborated"]["sourceAwardeeCount"], 331)
        self.assertNotIn("totValor", RECEIPT.read_text())
        self.assertNotIn("CSP-COMERCIO", RECEIPT.read_text())

    def test_drift_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            (d / "metadata.json").write_text("{}")
            with self.assertRaisesRegex(ValueError, "publisher original drift"):
                replay(d)

    @unittest.skipUnless(os.getenv("STAGO_PT_BASE_ORIGINALS") and shutil.which("pdftotext"), "local originals and pdftotext")
    def test_exact_originals_replay(self):
        actual = json.dumps(replay(Path(os.environ["STAGO_PT_BASE_ORIGINALS"])), ensure_ascii=False, indent=2) + "\n"
        self.assertEqual(actual.encode(), RECEIPT.read_bytes())


if __name__ == "__main__":
    unittest.main()
