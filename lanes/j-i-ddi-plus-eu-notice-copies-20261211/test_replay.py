from pathlib import Path
import tempfile
import unittest

from replay import DI, KEY, REF, appendix, replay


def line(lot, di=DI, ref=REF):
    return f'(01){di}(11)250212(17)260430(10){lot:06d}(241){ref}'


class BoundaryTests(unittest.TestCase):
    def setUp(self):
        self.lines = [line(n) for n in range(272001, 272010)]

    def text(self, rows=None, key=KEY):
        return key + '\n' + '\n'.join(self.lines if rows is None else rows)

    def test_exact_identity_and_nine_rows(self):
        self.assertEqual(appendix(self.text())[0], ('272001', '250212', '260430'))
        self.assertEqual(len(appendix(self.text())), 9)

    def test_duplicate_lot_different_date_is_still_duplicate(self):
        with self.assertRaisesRegex(ValueError, 'distinct lots'):
            appendix(self.text(self.lines[:8] + [self.lines[0].replace('250212', '250213')]))

    def test_wrong_notice_and_wrong_product_fail_closed(self):
        with self.assertRaisesRegex(ValueError, 'notice key'):
            appendix(self.text(key='RC-25-0005'))
        with self.assertRaisesRegex(ValueError, 'catalogue reference'):
            appendix(self.text(self.lines[:8] + [line(272009, ref='00515')]))

    def test_comparator_drift_fails_before_processing_captures(self):
        with tempfile.TemporaryDirectory() as location:
            p = Path(location) / 'projection.json'
            p.write_text('{}')
            with self.assertRaisesRegex(ValueError, 'approved comparison changed'):
                replay(Path(location), p)
