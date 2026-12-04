import csv
import io
import json
import os
from pathlib import Path
import unittest

from replay import EN_COLUMNS, FR_COLUMNS, mdall_observation, receipt, scan_federal, verify_mdall


def fixture(columns,rows):
    raw = io.StringIO(newline="")
    writer = csv.writer(raw,lineterminator="\r\n")
    writer.writerow([*columns,*(f"unused{i}" for i in range(15))])
    writer.writerows(rows)
    return io.BytesIO(raw.getvalue().encode())


class CoverageTests(unittest.TestCase):
    def test_only_official_name_columns_used_and_counted_once(self):
        for language,columns in (("en",EN_COLUMNS),("fr",FR_COLUMNS)):
            with self.subTest(language=language):
                raw = fixture(columns,[["1","Stágo example","EXAMPLE STAGO",*[""]*15],
                                       ["2","Other company","",*(["TEST STAGO"]+[""]*14)],
                                       ["3","Antistagolabs","",*[""]*15],
                                       ["4","Air Canada","AIR CANADA",*[""]*15]])
                actual = scan_federal(raw,language)
                self.assertEqual(actual["counts"], {"recordsScanned":4,"malformedRows":0,
                    "stagoWordMatches":1,"stagoSubstringOnlyMatches":1,"airCanadaControlMatches":1})

    def test_wrong_language_and_truncated_row_are_not_negative_evidence(self):
        with self.assertRaisesRegex(ValueError,"company schema"):
            scan_federal(fixture(EN_COLUMNS,[]),"fr")
        summary = scan_federal(fixture(EN_COLUMNS,[["1","EXAMPLE STAGO"]]),"en")
        self.assertEqual(summary["counts"]["malformedRows"],1)
        self.assertEqual(summary["counts"]["stagoWordMatches"],0)

    def test_http_success_placeholder_is_not_a_company(self):
        raw=b'{"company_id":0,"company_name":null,"company_status":null,"country_cd":null}'
        with self.assertRaisesRegex(ValueError,"wrong independent France control"):
            mdall_observation(raw,103099)
        with self.assertRaisesRegex(ValueError,"wrong independent France control"):
            mdall_observation(b'{"company_id":103099,"company_name":"DIAGNOSTICA STAGO SAS","company_status":"A","country_cd":"CA"}',103099)

    def test_receipt_keeps_two_language_editions_and_scope_separate(self):
        packet=receipt()
        rows=packet["federal"]["resources"]
        self.assertEqual({(x["language"],x["subset"]) for x in rows},{(lang,subset) for lang in ("en","fr")
                         for subset in ("active","inactive-or-dissolved")})
        for row in rows:
            self.assertRegex(row["sha256"],r"^[0-9a-f]{64}$")
            counts=row["counts"]
            self.assertEqual(counts["malformedRows"],0)
            self.assertEqual(counts["stagoWordMatches"],0)
            self.assertGreater(counts["airCanadaControlMatches"],0)
        self.assertEqual([x["requestId"] for x in packet["mdall"]["requests"]],[103099])
        self.assertEqual([x["fileName"] for x in packet["mdall"]["requests"]],["103099.json"])
        self.assertEqual([x["countryCode"] for x in packet["mdall"]["requests"]],["FR"])
        held=packet["notAdmitted"]["establishmentPublicService"]
        self.assertEqual(set(held),{"url","rights","reason"})
        self.assertNotIn("request",json.dumps(held))

    def test_both_actual_mdall_capture_sets(self):
        dirs=os.getenv("CA_STAGO_MDALL_ORIGINALS")
        if not dirs:
            self.skipTest("No original capture directories supplied")
        for directory in dirs.split(os.pathsep):
            verify_mdall(Path(directory))
