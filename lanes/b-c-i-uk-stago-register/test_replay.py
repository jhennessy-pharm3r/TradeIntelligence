import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from replay import DOCUMENT, KEY, NAME, build, certificate, history, overview, verify_raw

OVERVIEW = f'''
<h1>{NAME}</h1><p id="company-number">Company number <strong>{KEY}</strong></p>
<span id="company-type-value">Private limited Company</span>
<dd id="company-creation-date">18 January 2005</dd>
<h2 id="sic-title">Nature of business (SIC)</h2><span id="sic0">71200 - Technical testing and analysis</span>
<p id="private-control">Never project this fixture token</p>
'''
ROW = f'''
<tr><td>18 Jan 2005</td><td>NEWINC</td><td><strong>Incorporation</strong></td>
<td><a href="{DOCUMENT.replace('&', '&amp;')}">View PDF</a> (17 pages)</td></tr>
'''
CERT = f'''
CERTIFICATE OF INCORPORATION
OF A PRIVATE LIMITED COMPANY
Company No. 5335357
{NAME}
Given at Companies House, London, the 18th January 2005
Unrelated fixture token
'''


class CompanyReceiptTests(unittest.TestCase):
    def test_minimal_overview_and_sic(self):
        result = overview(OVERVIEW)
        self.assertEqual(result["companyNumber"], KEY)
        self.assertEqual(result["registeredSic"], [{"code": "71200", "labelAsDisplayed": "Technical testing and analysis"}])
        self.assertNotIn("fixture", json.dumps(result))

    def test_peer_identity_duplicate_or_sic_mismatch_fails(self):
        for wrong in [OVERVIEW.replace(KEY, "05335358"), OVERVIEW.replace(NAME, "PEER LIMITED"),
                      OVERVIEW.replace("71200", "99999"), OVERVIEW+'<span id="sic1">99999 - peer</span>',
                      OVERVIEW+OVERVIEW]:
            with self.subTest(control=wrong[:22]), self.assertRaises(ValueError):
                overview(wrong)

    def test_only_one_exact_filing_link_and_row(self):
        self.assertEqual(history(ROW)["indexRowDate"], "2005-01-18")
        for wrong in [ROW+ROW, ROW.replace("NEWINC", "CS01"),
                      ROW.replace("18 Jan 2005", "18 Jan 2006"), ROW.replace(KEY, "05335358")]:
            with self.subTest(control=wrong[:22]), self.assertRaises(ValueError):
                history(wrong)

    def test_certificate_has_padded_key_and_no_other_fields(self):
        found = certificate(CERT)
        self.assertEqual(found["companyNumberAsPrinted"], "5335357")
        self.assertEqual("0"+found["companyNumberAsPrinted"], KEY)
        self.assertEqual(found["physicalPage"], 1)
        self.assertNotIn("fixture token", json.dumps(found))
        for wrong in [CERT.replace("5335357", "5335358"), CERT.replace("2005", "2006"),
                      CERT.replace("PRIVATE", "PUBLIC"), CERT.replace(NAME, "PEER LIMITED")]:
            with self.subTest(control=wrong[:22]), self.assertRaises(ValueError):
                certificate(wrong)

    def test_changed_source_bytes_fail_before_extraction(self):
        with TemporaryDirectory() as temp:
            path = Path(temp) / "filing.pdf"
            path.write_bytes(b"%PDF-claimed test")
            with self.assertRaisesRegex(ValueError, "Unreviewed original bytes"):
                verify_raw(path, "0"*64)

    @unittest.skipUnless(os.environ.get("UK_STAGO_ORIGINAL_DIR"), "exact originals not supplied")
    def test_exact_original_sources_reproduce_receipt(self):
        expected = json.loads(Path(__file__).with_name("receipt.json").read_text(encoding="utf-8"))
        self.assertEqual(build(Path(os.environ["UK_STAGO_ORIGINAL_DIR"])), expected)


if __name__ == "__main__":
    unittest.main()
