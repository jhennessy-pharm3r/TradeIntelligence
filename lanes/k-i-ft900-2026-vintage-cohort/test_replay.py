import json
import os
from pathlib import Path
import unittest

from replay import PINS, as_published, build, headers, verified

LANE = Path(__file__).resolve().parent
ROOT = LANE.parents[1]
EXPECTED = (
    (5157, 5123, 34, 5157, 5422, -265),
    (5415, 5156, 260, 10571, 11280, -709),
    (5336, 5419, -83, 15910, 16997, -1087),
    (5082, 5346, -264, 20910, 22549, -1638),
    (5147, 5082, 65, 26058, 28116, -2058),
    (5425, 5145, 280, 31482, 33803, -2321),
    (5136, 5425, -289, 36617, 39546, -2929),
    (5645, 5139, 507, 42265, 44973, -2709),
    (5543, 5643, -99, 47805, 50293, -2488),
)


class Ft900CohortTests(unittest.TestCase):
    def test_exact_rows_markers_and_provenance(self):
        runtime = json.loads((LANE / "runtime.json").read_text())
        receipt = json.loads((LANE / "receipt.json").read_text())
        self.assertEqual(receipt["scope"]["sameIssueCellsReconciled"], 54)
        self.assertEqual([r["statisticalMonth"] for r in runtime], [f"2026-{m:02}" for m in range(1, 10)])
        self.assertEqual(len(receipt["issues"]), 9)
        for month, (r, evidence, expected) in enumerate(zip(runtime, receipt["issues"], EXPECTED, strict=True), 1):
            self.assertEqual(r["periods"], as_published(month, expected))
            self.assertEqual(r["accountingBasis"], "Census basis (not balance of payments)")
            pdf, book = evidence["pdf"], evidence["xlsx"]
            self.assertEqual((pdf["bytes"], pdf["sha256"]), PINS[month - 1][-3])
            self.assertEqual((book["bytes"], book["sha256"]), PINS[month - 1][-2])
            self.assertEqual((book["memberBytes"], book["memberSha256"]), PINS[month - 1][-1])
            self.assertEqual(set(r), {"item", "releaseDate", "statisticalMonth", "publishers", "releaseIds", "unit",
                                      "seasonallyAdjusted", "accountingBasis", "valuationBasis", "periods", "pdf", "xlsx"})

    def test_no_splicing_rounding_or_inferred_revision(self):
        january, march, april = [as_published(m, EXPECTED[m - 1]) for m in (1, 3, 4)]
        self.assertEqual(headers(1)[1], ("2026", "2025 (R)", "Change", "2026", "2025 (R)", "Change"))
        self.assertEqual(january[1]["period"], "2025-12")
        self.assertEqual(january[4]["through"], "2025-01")
        self.assertTrue(january[4]["revisedMarkerPrinted"])
        self.assertEqual(april[1], {"printedLabel": "March 2026", "period": "2026-03", "value": 5346})
        self.assertEqual(march[0]["value"], 5336)
        self.assertNotEqual(april[3]["value"] - april[4]["value"], april[5]["value"])
        self.assertEqual(april[5]["value"], -1638)
        self.assertEqual(EXPECTED[-2][0], 5645)
        self.assertEqual(EXPECTED[-1][1], 5643)
        self.assertEqual(EXPECTED[-1][2], -99)

    def test_replaces_no_missing_or_mutated_original(self):
        with self.assertRaisesRegex(ValueError, "fingerprint mismatch"):
            verified(b"wrong bytes", PINS[0][-3], "fixture")
        with self.assertRaises(FileNotFoundError):
            build(LANE / "no-originals-here", ROOT)

    @unittest.skipUnless(os.environ.get("FT900_ORIGINALS"), "set FT900_ORIGINALS to validate exact public originals")
    def test_replay_all_originals(self):
        runtime, receipt = build(Path(os.environ["FT900_ORIGINALS"]), ROOT)
        self.assertEqual(runtime, json.loads((LANE / "runtime.json").read_text()))
        self.assertEqual(receipt, json.loads((LANE / "receipt.json").read_text()))


if __name__ == "__main__":
    unittest.main()
