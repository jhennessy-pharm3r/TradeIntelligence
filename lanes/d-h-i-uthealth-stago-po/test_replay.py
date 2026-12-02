from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock

from replay import (BUYER, INDEX, ITEM, ORDER, REFERENCES, REGISTER, ROW_FIELDS, VENDOR,
                    checked_bytes, register_projection, verify_controls, verify_index, verify_line)


class ProcurementReplayTests(unittest.TestCase):
    def setUp(self):
        self.row = {"po": ORDER, "line": "1", "vendor": VENDOR, "date": "1/11/2024",
                    "units": "2", "uom": "EA", "item": ITEM}

    def test_only_published_po_line_metadata(self):
        self.assertEqual(verify_line({**self.row, "out_of_scope": "omitted"}), {
            "poNumberAsPrinted": ORDER, "lineNumber": 1, "approvedOn": "2024-01-11",
            "supplierAsPrinted": VENDOR, "equipmentDescriptorAsPrinted": ITEM,
            "orderedQuantity": 2, "unitAsPrinted": "EA",
        })
        self.assertEqual(len(ROW_FIELDS), 7)

    def test_different_line_role_date_model_or_unit_rejected(self):
        for k, v in (("po", "1360170"), ("line", "2"), ("vendor", "Other vendor"),
                     ("date", "1/17/2024"), ("item", "STA-R Max3"), ("units", "3"), ("uom", "BOX")):
            with self.subTest(k=k, v=v), self.assertRaises(ValueError):
                verify_line({**self.row, k: v})

    def test_freight_and_discount_control_are_not_equipment(self):
        excluded = [(ORDER, "2", "Instrument Freight Cost"),
                    (ORDER, "3", "LESS COMMITTED POST WARRANTY COVERAGE DISCOUNT")]
        self.assertEqual(verify_controls(excluded), [
            {"lineNumber": 2, "exclusion": "freight"}, {"lineNumber": 3, "exclusion": "discount"},
        ])
        for wrong in (excluded[::-1], excluded[:1], [excluded[0], (ORDER, "3", ITEM)]):
            with self.assertRaises(ValueError):
                verify_controls(wrong)

    def test_publisher_index_requires_one_exact_month_and_file(self):
        correct = f'<a href="{REFERENCES[REGISTER]}">JANUARY</a>'
        verify_index(correct.encode())
        for bad in (correct + correct, correct.replace("JANUARY", "FEBRUARY"),
                    correct.replace("/2024/02/", "/2025/02/")):
            with self.assertRaises(ValueError):
                verify_index(bad.encode())

    def test_wrong_buyer_fails_before_any_po_extraction(self):
        d = Mock()
        d.__enter__ = Mock(return_value=d)
        d.__exit__ = Mock(return_value=False)
        page = Mock(rotation=90, cropbox=(0, 0, 612, 1008))
        d.__getitem__ = Mock(return_value=page)
        for wrong in ("The University of Texas Health Science Center at Houston",
                      "The University of Texas at San Antonio"):
            page.get_text.return_value = wrong
            with unittest.mock.patch("replay.open_pdf", return_value=d), self.assertRaisesRegex(ValueError, "wrong period purchaser"):
                register_projection(b"not a document")
        self.assertNotEqual(BUYER, page.get_text.return_value)
        page.search_for.assert_not_called()

    def test_exact_source_pin_rejects_byte_content_and_url_drift(self):
        raw = b"test-only"
        pin = {"url": REFERENCES[INDEX], "sha256": sha256(raw).hexdigest(), "bytes": len(raw)}
        with TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p / INDEX).write_bytes(raw)
            self.assertEqual(checked_bytes(p, INDEX, pin), raw)
            with self.assertRaises(ValueError):
                checked_bytes(p, INDEX, {**pin, "url": REFERENCES[REGISTER]})
            (p / INDEX).write_bytes(b"test-diff")
            with self.assertRaisesRegex(ValueError, "digest changed"):
                checked_bytes(p, INDEX, pin)


if __name__ == "__main__":
    unittest.main()
