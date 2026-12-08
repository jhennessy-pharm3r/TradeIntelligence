from copy import deepcopy
import json
from pathlib import Path
import tempfile
import unittest

from replay import RECEIPT, replay, verify_page


class NoticeTests(unittest.TestCase):
    def setUp(self):
        self.r = json.loads(RECEIPT.read_text())
        self.good = "January 28th 2019\nReference: RC-18-0003\nSTA® – VWF:RCo (ref. 01191)\n" + "\n".join(
            f'Lot {x["number"]} – Exp. {x["expiryAsPrinted"]}' for x in self.r["lots"]
        )

    def test_lot_table_rejects_swapped_dates_and_extra_rows(self):
        verify_page(self.good, self.r)
        for bad in [self.good.replace("2020-03-31", "2020-04-30"), self.good + "\nLot 202474 – Exp. 2020-03-31"]:
            with self.assertRaisesRegex(ValueError, "lot and expiry"):
                verify_page(bad, self.r)

    def test_exact_reference_rejects_near_candidate(self):
        with self.assertRaisesRegex(ValueError, "identifier"):
            verify_page(self.good.replace("01191", "01190"), deepcopy(self.r))

    def test_different_download_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / "notice.pdf"
            file.write_bytes(b"<html>not PDF</html>")
            with self.assertRaisesRegex(ValueError, "bytes differ"):
                replay(file)
