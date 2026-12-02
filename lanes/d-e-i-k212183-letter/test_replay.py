import json
import os
from pathlib import Path
import unittest

from replay import DATE, HTML, KEY, NAMES, PDF, build, compare_archive, detail_fields, pdf_fields, verified

FIRST = f"June 7, 2023\nRe: {KEY}\n    Trade/Device Name: {NAMES}\nignored fixture address"
DETAIL = "".join(f"<tr><th>{k}</th><td>{v}</td></tr>" for k,v in [
    ("510(k) Number",KEY),("Device Name",NAMES),("Decision Date","06/07/2023"),
    ("Decision","Substantially Equivalent (SESE)"),("Classification Product Code","JPA")])

class HistoricalLetter(unittest.TestCase):
    def test_only_admin_page_one_fields(self):
        source=pdf_fields(FIRST)
        self.assertEqual(source,{"letterDate":DATE,"reference":KEY,"deviceNamesAsPrinted":NAMES,"pdfPage":1})
        self.assertNotIn("fixture address",json.dumps(source))
        for text in [FIRST+FIRST,FIRST.replace(KEY,"K212182"),FIRST.replace("June 7","June 8"),FIRST.replace(NAMES,"different")]:
            with self.subTest(text=text),self.assertRaises(ValueError):
                pdf_fields(text)

    def test_official_html_is_exact_and_does_not_add_an_identity(self):
        self.assertEqual(detail_fields(DETAIL),{"decisionDate":DATE,"decisionCode":"SESE","productCode":"JPA"})
        for text in [DETAIL+DETAIL,DETAIL.replace("JPA","QFR"),DETAIL.replace("06/07/2023","06/08/2023")]:
            with self.subTest(text=text),self.assertRaises(ValueError):
                detail_fields(text)

    def test_fixed_existing_archive_row_only(self):
        target=Path(__file__).resolve().parents[1]/"d-e-decisions"/"decision-receipt.json"
        self.assertEqual(compare_archive(target.read_bytes())["existingArchiveLogicalRecord"],68441)
        with self.assertRaises(ValueError):
            compare_archive(target.read_bytes()+b"\n")

    def test_unreviewed_originals_fail_before_extraction(self):
        for spec in [PDF,HTML]:
            with self.subTest(spec=spec[0]),self.assertRaisesRegex(ValueError,"Unreviewed original"):
                verified(b"invalid",spec)

    @unittest.skipUnless(os.environ.get("FDA_LETTER_ORIGINALS"),"exact inputs required for original replay")
    def test_source_original_replay(self):
        v=build(Path(os.environ["FDA_LETTER_ORIGINALS"]))
        self.assertEqual(v["coverage"]["newDecisionKeys"],0)
        self.assertEqual((json.dumps(v,ensure_ascii=False,indent=2)+"\n").encode(),Path(__file__).with_name("receipt.json").read_bytes())
