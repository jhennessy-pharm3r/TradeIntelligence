from pathlib import Path
import json
import os
import tempfile
import unittest

from replay import CAPTURES, get_text, project, replay

HERE = Path(__file__).resolve().parent
SYNTHETIC = """Public Summary
Summary for ARTG Entry:     436771     Diagnostica Stago Pty Ltd - Instrument/analyser IVDs
Sponsor                         Diagnostica Stago Pty Ltd
ARTG Start Date                 23/01/2024
Manufacturers
Name                                   Unused column
Tcoag Ireland Ltd                      Synthetic omitted field
Products
Product Type           IVD              Effective Date           23/01/2024
Page 1 of 1             Produced at 02.12.2026 at 08:59:53 AEDT
"""


class ExactArtg(unittest.TestCase):
    def test_distinct_date_grains_and_minimal_projection(self):
        row = project(SYNTHETIC)
        self.assertEqual(row["artgStartDate"], "2024-01-23")
        self.assertEqual(row["productsTableEffectiveDate"], "2024-01-23")
        self.assertEqual(row["reportProductionDayAsDisplayed"], "2026-12-02")
        self.assertNotIn("Synthetic omitted field", json.dumps(row))
        self.assertEqual(set(row["rolesAsReported"]), {"Sponsor", "Manufacturers"})

    def test_wrong_key_role_boundary_or_date_rejected(self):
        for changed in (
            SYNTHETIC.replace("436771", "413010"),
            SYNTHETIC.replace("Manufacturers", "Producers"),
            SYNTHETIC.replace("Tcoag Ireland Ltd", "Tcoag Ireland Limited"),
            SYNTHETIC.replace("Tcoag Ireland Ltd", "Other company    Tcoag Ireland Ltd"),
            SYNTHETIC.replace("Effective Date           23/01/2024", "Effective Date           24/01/2024"),
            SYNTHETIC.replace("Products\n", "Products\nProducts\n"),
            SYNTHETIC + "Sponsor     Diagnostica Stago Pty Ltd\n",
            SYNTHETIC.replace("AEDT", "UTC"),
        ):
            with self.assertRaises(ValueError):
                project(changed)

    def test_wrong_bytes_rejected_before_pdf_tool(self):
        with tempfile.TemporaryDirectory() as td:
            file = Path(td, "fake.pdf")
            file.write_bytes(b"%PDF-1.5 unrelated fixture")
            with self.assertRaisesRegex(ValueError, "Unreviewed original bytes"):
                get_text(file, CAPTURES[0][1], CAPTURES[0][2])

    @unittest.skipUnless(os.environ.get("ARTG_436771_ORIGINALS"), "Originals not supplied")
    def test_exact_three_pins_and_projection_replay(self):
        path = Path(os.environ["ARTG_436771_ORIGINALS"])
        row = replay(path)
        self.assertEqual(row, json.loads((HERE / "receipt.json").read_bytes()))
        self.assertEqual(row["coverage"]["selectedRegistryEntries"], 1)
        self.assertTrue(row["source"]["matchingSelectedFacts"])
        self.assertFalse(row["source"]["matchingRawBytes"])
        ctrl = get_text(path / CAPTURES[2][0], CAPTURES[2][1], CAPTURES[2][2])
        with self.assertRaisesRegex(ValueError, "Wrong ARTG identifier"):
            project(ctrl)
