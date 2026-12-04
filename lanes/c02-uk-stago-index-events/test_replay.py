import json
import os
import unittest
from pathlib import Path

from replay import HERE, project, replay

RECEIPT = json.loads((HERE / "receipt.json").read_text())


def fixture():
    selected = {
        1: ("28 Aug 2026", "CS01", "Confirmation statement made on 17 January 2026"),
        7: ("23 Jan 2026", "CS01", "Confirmation statement made on 18 January 2026"),
        18: ("25 Jan 2022", "SH01", "Statement of capital following an allotment of shares on 20 December 2021"),
    }
    lines = ["<h1>DIAGNOSTICA STAGO UK LTD</h1><p id='company-number'>Company number <b>05335357</b></p>",
             "<table id='fhTable'><tr><th>Date</th></tr>"]
    for i in range(1, 26):
        date, typ, event = selected.get(i, ("02 Feb 2004", "TST1", "synthetic unselected description"))
        lines.append(f"<tr><td>{date}</td><td>{typ}</td><td>{event} <span>SYNTHETIC-EXCLUDED</span></td></tr>")
    return ("".join(lines) + "</table>").encode("utf-8")


class IndexEventTests(unittest.TestCase):
    def test_retained_exact_captures(self):
        stored = os.environ.get("UK_INDEX_EVENT_ORIGINALS")
        if not stored:
            self.skipTest("retained captures not supplied")
        a, b = map(Path, stored.split(os.pathsep))
        self.assertEqual(replay(a), RECEIPT)
        self.assertEqual(replay(b), RECEIPT)
        self.assertEqual((a / "index.html").read_bytes(), (b / "index.html").read_bytes())

    def test_project_only_factual_date_fields(self):
        out = project(fixture())
        self.assertEqual(out["selectedAdministrativeFilingRows"], RECEIPT["selectedAdministrativeFilingRows"])
        self.assertEqual(out["companyNumber"], "05335357")
        self.assertEqual(out["pageIndexRows"], 25)
        self.assertNotIn("SYNTHETIC-EXCLUDED", json.dumps(out))
        self.assertNotIn("synthetic unselected description", json.dumps(out))

    def test_wrong_exact_identity_row_type_and_missing_table_fail(self):
        raw = fixture()
        for original, changed in ((b"05335357", b"04524238"), (b"DIAGNOSTICA STAGO UK LTD", b"TCOAG UK LIMITED"),
                                  (b"<td>SH01</td>", b"<td>SH02</td>"), (b"id='fhTable'", b"id='elsewhere'")):
            with self.subTest(original=original), self.assertRaises(ValueError):
                project(raw.replace(original, changed))

    def test_duplicate_confirmation_event_or_wrong_chronology_fails(self):
        raw = fixture()
        for original, changed in (
            (b"17 January 2026", b"18 January 2026"),
            (b"20 December 2021", b"20 December 2023"),
            (b"20 December 2021", b"unknown date"),
            (b"made on 17 January 2026", b"made on 17 January 2026 Confirmation statement made on 16 January 2026"),
        ):
            with self.subTest(original=original, changed=changed), self.assertRaises(ValueError):
                project(raw.replace(original, changed))
