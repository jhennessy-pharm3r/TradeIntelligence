import json
import os
from pathlib import Path
import tempfile
import unittest
from replay import replay

RECEIPT = json.loads(Path(__file__).with_name("receipt.json").read_text())


class NeoPTimalTests(unittest.TestCase):
    def test_exact_refs_stay_in_manufacturer_source(self):
        self.assertEqual(RECEIPT["manufacturerIfu"]["historicalRefs"], ["01163", "01164", "01165"])
        self.assertEqual(RECEIPT["fdaReview"]["namedSizes"], [5, 10])
        self.assertFalse(RECEIPT["fdaReview"]["literalRefsPrintedOnPage"])

    def test_roles_are_not_current_formula(self):
        self.assertEqual(RECEIPT["fdaReview"]["humanPlasmaRole"], "test specimen")
        self.assertEqual(RECEIPT["manufacturerIfu"]["historicalRoles"]["sodiumAzide"], "preservative")
        self.assertEqual(RECEIPT["manufacturerIfu"]["separatelyRequiredAccessories"], ["00797", "00801"])
        self.assertFalse(RECEIPT["currentFormulaVerified"])

    def test_corrupted_original_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name in RECEIPT["pins"]:
                (root / name).write_bytes(b"wrong")
            with self.assertRaises(ValueError):
                replay(root)

    @unittest.skipUnless(os.environ.get("NEO_CAPTURES"), "original captures not supplied")
    def test_source_replay(self):
        self.assertEqual(replay(Path(os.environ["NEO_CAPTURES"])), RECEIPT)


if __name__ == "__main__":
    unittest.main()
