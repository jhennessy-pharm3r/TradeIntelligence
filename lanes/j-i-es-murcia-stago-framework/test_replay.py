import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import PINS, replay

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads((HERE / "receipt.json").read_text())


class FrameworkTests(unittest.TestCase):
    def test_one_framework_two_lots(self):
        self.assertEqual(RECEIPT["frameworkCount"], 1)
        self.assertEqual(RECEIPT["notice"]["scopeLotNumbers"], [2])
        self.assertEqual(RECEIPT["agreement"]["scopeLotNumbers"], [2, 4])

    def test_amounts_never_become_spend(self):
        self.assertEqual(RECEIPT["notice"]["supplierOfferedAmountEUR"], 0)
        self.assertEqual(RECEIPT["notice"]["lot2EstimateEUR"], 1000000)
        self.assertEqual(RECEIPT["notice"]["frameworkEstimateEUR"], 2880000)
        self.assertFalse(RECEIPT["spendVerified"])
        self.assertEqual(RECEIPT["verifiedSpecificOrders"], [])
        self.assertFalse(RECEIPT["shipmentOrDeliveryVerified"])

    def test_wrong_bytes_rejected(self):
        with tempfile.TemporaryDirectory() as workspace:
            root = Path(workspace)
            for name in PINS:
                (root / name).write_bytes(b"wrong")
            with self.assertRaisesRegex(ValueError, "Digest mismatch"):
                replay(root)

    @unittest.skipUnless(os.environ.get("MURCIA_CAPTURES"), "original captures not supplied")
    def test_original_documents(self):
        self.assertEqual(replay(Path(os.environ["MURCIA_CAPTURES"])), RECEIPT)


if __name__ == "__main__":
    unittest.main()
