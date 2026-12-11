import json
import os
from pathlib import Path
import tempfile
import unittest

from replay import replay

RECEIPT = json.loads(Path(__file__).with_name("receipt.json").read_text())


class MurciaOrderTests(unittest.TestCase):
    def test_six_orders_eight_lines(self):
        rows = RECEIPT["orders"]
        self.assertEqual(len({row["order"] for row in rows}), 6)
        self.assertEqual(sum(len(row["lines"]) for row in rows), 8)
        self.assertEqual(sum(row["totalCentsBeforeVAT"] for row in rows), 429021)
        self.assertEqual(RECEIPT["lineTotalCentsBeforeVAT"], 429021)

    def test_dates_not_used_to_join_the_parent(self):
        self.assertEqual(RECEIPT["coverageThrough"], "2025-07-08")
        self.assertEqual(sum(row["date"] < "2025-04-30" for row in RECEIPT["orders"]), 4)
        self.assertEqual(sum(row["date"] >= "2025-05-28" for row in RECEIPT["orders"]), 1)
        self.assertFalse(RECEIPT["parentFrameworkVerified"])
        self.assertFalse(RECEIPT["paymentOrDeliveryVerified"])

    def test_pins_reject_wrong_bytes(self):
        with tempfile.TemporaryDirectory() as directory:
            folder = Path(directory)
            for name in ("child-a", "child-b"):
                (folder / name).write_bytes(b"wrong")
            with self.assertRaises(ValueError):
                replay(folder)

    @unittest.skipUnless(os.environ.get("MURCIA_CAPTURES"), "original CSV captures not supplied")
    def test_source_receipt(self):
        self.assertEqual(replay(Path(os.environ["MURCIA_CAPTURES"])), RECEIPT)


if __name__ == "__main__":
    unittest.main()
