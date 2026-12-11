import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import unittest

R = json.loads(Path(__file__).with_name("receipt.json").read_text())

class ReceiptTest(unittest.TestCase):
    def test_one_dated_row(self):
        self.assertEqual((R["source"]["meeting"], R["source"]["date"], R["source"]["pages"], R["source"]["row"]), (92, "2025-06-30", [8, 9], 10))

    def test_model_specific_condition(self):
        self.assertEqual({x["ref"]: x["additional_prerequisite_named"] for x in R["references"]},
                         {"00339": False, "00333": True, "00334": True})

    def test_roles_and_negative_scope(self):
        self.assertIsNone(R["roles"]["manufacturing_site_country_in_minutes"])
        self.assertEqual(R["registration_letters_verified"], [])
        self.assertFalse(R["current_registration_verified"])
        self.assertFalse(R["partner_qualified"])
        self.assertEqual((R["shipments_verified"], R["runtime_rows_added"]), (0, 0))

    @unittest.skipUnless(os.getenv("DRAP_ORIGINAL"), "set DRAP_ORIGINAL to independently obtained official PDF")
    def test_source_bytes_and_row(self):
        path = Path(os.environ["DRAP_ORIGINAL"])
        raw = path.read_bytes()
        self.assertEqual(len(raw), R["source"]["bytes"])
        self.assertEqual(hashlib.sha256(raw).hexdigest(), R["source"]["sha256"])
        pages = subprocess.check_output(["pdftotext","-layout","-f","8","-l","9",str(path),"-"],text=True)
        row = re.split(r"\n11\.\s+", re.split(r"\n10\.\s+", pages, maxsplit=1)[1], maxsplit=1)[0]
        self.assertEqual(set(re.findall(r"\b00\d{3}\b", "\n".join(line[69:104] for line in row.splitlines()))), {"00339","00333","00334"})
        decision = "\n".join(line[104:] for line in row.splitlines())
        for literal in ["Approved.", "separate fee", "application form", "issuance of registration", "Screen ⑤", "dRVV Confirm"]:
            self.assertIn(literal, decision)
        self.assertNotIn("Screen ②", decision)
