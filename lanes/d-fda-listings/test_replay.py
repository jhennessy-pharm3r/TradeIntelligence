"""Fail-closed join and immutable-source tests (no external calls)."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import replay


class ReplayTests(unittest.TestCase):
    def test_exact_ids_not_float_coercion(self):
        self.assertEqual(replay.file_id("1755983944.0", proprietary=True), "1755983944")
        self.assertEqual(replay.file_id("1755983944", proprietary=True), "1755983944")
        self.assertIsNone(replay.file_id("1755983944.0"))
        for malformed in ("1755983944.00", "1755983944.1", "17e4", "017", " 17", "17 ", "٢"):
            self.assertIsNone(replay.file_id(malformed, proprietary=True))

    def test_changed_zip_not_interpreted_as_live_source(self):
        with TemporaryDirectory() as folder:
            (Path(folder) / "Registration.zip").write_bytes(b"other vintage")
            with self.assertRaisesRegex(ValueError, "Changed original FDA vintage"):
                replay.consume(Path(folder), "", "registration", lambda row, n: self.fail("bad ZIP parsed"))

    def synthetic(self, *, wrong_key=False, extra_code=False, same_code=False, only_unmatched_name=False):
        anchor = json.loads(replay.C_RECEIPT.read_text())
        files = {
            "registration": [{"ADDRESS_TYPE_ID":"F", "FEI_NUMBER":"2245451", "REG_KEY":"12815" if not wrong_key else "103"}],
            "listing": [{"REG_KEY":"12815", "REGISTRATION_LISTING_ID":"12", "KEY_VAL":"23"}],
            "code": [{"key_val":"23", "PRODUCT_CODE":"JPA"}],
            "name": [{"key_val":"23.0" if not only_unmatched_name else "23.00", "LISTING_PROP_NAME_ID":"1", "PROPRIETARY_NAME":"ordinary equipment fixture"}],
        }
        if extra_code:
            files["code"] += [{"key_val":"23", "PRODUCT_CODE":"ABC"}]
        if same_code:
            files["code"] += [{"key_val":"23", "PRODUCT_CODE":"JPA"}]

        def consume(folder, suffix, kind, visit):
            for i, row in enumerate(files[kind], 71 if kind=="registration" else 2):
                visit(row, i)
            return {"member_packaging_timestamp_unzoned":[2026,11,30]}
        with patch.object(replay, "consume", consume), patch.object(replay, "ELIGIBLE", {"12"}):
            return replay.replay(None, "", anchor)

    def test_wrong_facility_key_rejected(self):
        with self.assertRaisesRegex(ValueError, "Ambiguous exact facility registration join"):
            self.synthetic(wrong_key=True)

    def test_admitted_record_cannot_change_into_multi_code(self):
        with self.assertRaisesRegex(ValueError, "no longer uniquely classed"):
            self.synthetic(extra_code=True)

    def test_identical_source_code_pair_rejected(self):
        with self.assertRaisesRegex(ValueError, "Duplicate selected FDA FILE ID/product-code pair"):
            self.synthetic(same_code=True)

    def test_name_row_must_match_exactly(self):
        self.assertEqual(self.synthetic()["coverage"]["distinct_proprietary_name_strings"], 1)
        with self.assertRaisesRegex(ValueError, "Missing admitted proprietary name"):
            self.synthetic(only_unmatched_name=True)
