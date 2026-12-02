"""Independent scope controls for the exact DEN180017 source receipt."""
import json
import os
from pathlib import Path
import unittest

from replay import APPROVED_FIELDS, FDA_NAME, INPUTS, KEY, LEGACY_NAME, compare, orig, receipt, select_candidate, select_fda

FDA = b"""<html><h1>Device Classification Under Section 513(f)(2)(De Novo)</h1>
<table><tr><th>De Novo Number</th><td>DEN180017</td></tr>
<tr><th>Device Name</th><td>Quantra Hemostasis Analyzer, QPlus Cartridge</td></tr>
<tr><th>Requester</th><td><table><tr><td>hemosonics, llc</td></tr>
<tr><td>EXCLUDED ADDRESS FIXTURE</td></tr></table></td></tr>
<tr><th>Contact</th><td>EXCLUDED CONTACT FIXTURE</td></tr>
<tr><th>Classification Product Code</th><td><a>QFR</a></td></tr>
<tr><th>Decision Date</th><td>03/12/2019</td></tr>
<tr><th>Decision</th><td>granted (DENG)</td></tr></table></html>"""


def old():
    records = [{"record":{"k_number":f"K{i:06d}"}} for i in range(34)]
    records.insert(11,{"record":{"k_number":KEY,"applicant":"Hemosonics, LLC","decision_date":"2019-03-12",
        "device_name":"Quantra Hemostasis Analyzer, QPlus Cartridge","product_code":"QFR","city":"EXCLUDED CITY FIXTURE"}})
    return {"records":records}


class ExactDeNovo(unittest.TestCase):
    def test_only_reviewed_fda_fields_no_address_or_contact(self):
        parsed=select_fda(FDA)
        self.assertEqual(parsed,APPROVED_FIELDS)
        self.assertNotIn("EXCLUDED",str(parsed))

    def test_wrong_pathway_key_decision_and_other_fields_fail_closed(self):
        for a,b in ((b"De Novo)",b"510(k))"), (b"DEN180017",b"DEN180018"),
                    (b"granted (DENG)",b"other (XXXX)"), (b"03/12/2019",b"03/13/2019"),
                    (b"QFR",b"AAA"), (b"<th>Decision</th>",b"<th>Decision Date</th>"),
                    (b'<td>hemosonics, llc</td>',b'<td><p>hemosonics, llc</p></td>')):
            with self.subTest(a=a),self.assertRaises(ValueError):
                select_fda(FDA.replace(a,b))

    def test_legacy_one_den_key_not_derived_from_k_number_column_name(self):
        safe,counts=select_candidate(json.dumps(old()).encode())
        self.assertEqual(counts,{"inventoryRows":35,"kNumberPattern":34,"denNumberPattern":1})
        self.assertEqual(safe["decisionKey"],KEY)
        self.assertNotIn("EXCLUDED",str(safe))
        self.assertNotIn("pathway",safe)
        for op in (lambda d:d["records"].append(d["records"][11]),
                   lambda d:d["records"].insert(0,d["records"].pop(11)),
                   lambda d:d["records"][11]["record"].update(decision="historical fixture")):
            candidate=old()
            op(candidate)
            with self.assertRaises(ValueError):
                select_candidate(json.dumps(candidate).encode())

    def test_preserve_case_difference_and_reject_substantive_conflict(self):
        candidate,_=select_candidate(json.dumps(old()).encode())
        f=select_fda(FDA)
        links=compare(f,candidate)
        self.assertEqual(links["organizationLabel"],"case_only_text_difference")
        self.assertEqual(links["decision"],"official_only")
        self.assertEqual(compare(f,{**candidate,"applicantAsPrinted":"Other, Inc."})["organizationLabel"],"conflict")
        self.assertEqual(compare(f,{**candidate,"deviceNameAsPrinted":"Another device"})["deviceName"],"conflict")

    def test_changed_source_bytes_rejected(self):
        for filename in (FDA_NAME,LEGACY_NAME):
            with self.subTest(filename=filename),self.assertRaisesRegex(ValueError,"original bytes differ"):
                orig(bytes(INPUTS[filename][1]),filename)

    @unittest.skipUnless(os.getenv("DEN180017_ORIGINALS"), "exact original captures not supplied")
    def test_exact_official_and_candidate_bytes_match_committed_receipt(self):
        actual=receipt(Path(os.environ["DEN180017_ORIGINALS"]))
        formatted=(json.dumps(actual,ensure_ascii=False,indent=2)+"\n").encode()
        self.assertEqual(formatted,Path(__file__).with_name("receipt.json").read_bytes())
        self.assertEqual(actual["coverage"]["officialDeNovoDecisionsVerified"],1)
        self.assertEqual(actual["coverage"]["decisionsAdmittedToApp"],0)
        self.assertEqual(actual["pathway"],"De Novo")
        self.assertNotIn("city",actual["legacy"])


if __name__ == "__main__":
    unittest.main()
