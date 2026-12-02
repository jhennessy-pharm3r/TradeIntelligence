import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import AFFILIATE, DATE, HISTORY, PROFILE, SUBSIDIARY, build, read, verify

ARTICLE = f"{DATE}; out-of-scope-content {PROFILE}. {AFFILIATE}"


class CorporateSourceScope(unittest.TestCase):
    def test_keep_source_labels_and_date_precisions_separate(self):
        first, second, third = verify(HISTORY,ARTICLE,SUBSIDIARY)
        self.assertEqual(first["reportedYear"],2008)
        self.assertEqual(second["statementDate"],"2016-07-04")
        self.assertNotIn("statementDate",third)
        self.assertEqual(third["capturedOn"],"2026-12-02")
        self.assertNotIn("out-of-scope-content",json.dumps([first,second,third]))
        self.assertNotEqual(second["subjectAsPrinted"],third["subjectAsPrinted"])

    def test_endorse_no_substitute_date_or_corporate_type(self):
        for inputs in [(HISTORY.replace("2008","2009"),ARTICLE,SUBSIDIARY),
                       (HISTORY,ARTICLE.replace(DATE,"June 2016"),SUBSIDIARY),
                       (HISTORY,ARTICLE.replace(AFFILIATE,AFFILIATE.replace("affiliate","subsidiary")),SUBSIDIARY),
                       (HISTORY,ARTICLE,SUBSIDIARY.replace("subsidiary","customer")),
                       (HISTORY + HISTORY,ARTICLE,SUBSIDIARY),
                       (HISTORY,ARTICLE.replace(PROFILE,"Other paragraph"),SUBSIDIARY)]:
            with self.subTest(a=inputs[0]), self.assertRaises(ValueError):
                verify(*inputs)

    def test_original_pin_fails_before_processing(self):
        with TemporaryDirectory() as folder:
            p=Path(folder)
            (p/"about.html").write_text(SUBSIDIARY)
            with self.assertRaisesRegex(ValueError,"Unreviewed original bytes"):
                read(p,"about.html")

    @unittest.skipUnless(os.environ.get("STAGO_CANADA_ORIGINALS"),"exact originals not supplied")
    def test_originals_replay_receipt_byte_identically(self):
        b=build(Path(os.environ["STAGO_CANADA_ORIGINALS"]))
        self.assertEqual((json.dumps(b,ensure_ascii=False,indent=2)+"\n").encode(),Path(__file__).with_name("receipt.json").read_bytes())
