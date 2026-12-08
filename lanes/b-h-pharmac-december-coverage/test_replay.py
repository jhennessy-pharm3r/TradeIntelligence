import tempfile
import unittest
from pathlib import Path

from replay import inventory, replay


class CoverageReplayTests(unittest.TestCase):
    def test_scope_and_casefold(self):
        self.assertEqual(
            inventory([
                ("title", None, None),
                ("SupplierName", "BrandName", "Price"),
                ("Diagnostica STAGO", "stago", None),
                ("Other", None, "stago"),
                (None, "StAgO", 9),
            ], ["SupplierName", "BrandName"], "stago", "title"),
            (3, 2),
        )

    def test_missing_and_duplicate_headers_fail_closed(self):
        for header in [("Brand",), ("SupplierName", "SupplierName")]:
            with self.subTest(header=header), self.assertRaises(ValueError):
                inventory([("title",), header], ["SupplierName"], "stago", "title")

    def test_changed_bytes_fail_before_opening(self):
        with tempfile.TemporaryDirectory() as d:
            directory = Path(d)
            (directory / "All-Products.xlsx").write_bytes(b"not the original")
            with self.assertRaisesRegex(ValueError, "reviewed bytes differ"):
                replay(directory)
