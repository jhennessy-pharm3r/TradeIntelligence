import json
import os
from pathlib import Path
import tempfile
import unittest
from replay import review_record, replay

HERE = Path(__file__).resolve().parent
RECEIPT = json.loads(HERE.joinpath('receipt.json').read_text())
BASE = dict(scenario='hypothetical-ordinary-equipment', jurisdiction='CA',
            subject='device-record', question_date='2026-10-03', record_kind='device-record',
            observed_on='2026-10-03', date_basis='explicit-source-observation-day',
            identity='exact', record_state='as-shown')


class CanadianRecordScope(unittest.TestCase):
    def check(self, expected, **overrides):
        self.assertEqual(review_record(dict(BASE, **overrides)), expected)

    def test_same_type_is_not_authorization(self):
        self.check('same-type-evidence-only')
        self.check('same-type-evidence-only', subject='establishment-record', record_kind='establishment-record')

    def test_licence_types_and_record_identities_do_not_substitute(self):
        self.check('scope-conflict', subject='establishment-record')
        self.check('scope-conflict', record_kind='establishment-record')
        self.check('scope-conflict', identity='mismatch')
        self.check('insufficient-evidence', identity=None)

    def test_archive_and_unknown_are_not_current(self):
        self.check('historical-only', record_state='archived')
        self.check('insufficient-evidence', record_state='archived', observed_on=None)
        self.check('insufficient-evidence', record_state='unknown')
        self.check('insufficient-evidence', record_state='active')
        self.check('insufficient-evidence', date_basis='page-modified')
        self.check('insufficient-evidence', observed_on='2026-10-02')
        self.check('insufficient-evidence', observed_on=None)
        self.check('insufficient-evidence', observed_on='2026-02-30', question_date='2026-02-30')
        self.check('insufficient-evidence', observed_on='2026-10', question_date='2026-10')

    def test_archived_record_cannot_backfill_or_extend_the_requested_day(self):
        self.check('historical-only', record_state='archived', observed_on='2026-10-03')
        self.check('insufficient-evidence', record_state='archived', observed_on='2026-10-04')
        self.check('insufficient-evidence', record_state='archived', observed_on='2026-10-02')
        self.check('insufficient-evidence', record_state='archived', observed_on='2026-10-03',
                   date_basis='filing-date')

    def test_outside_or_unstructured_fails_closed(self):
        self.check('outside-scope', jurisdiction='US')
        self.check('outside-scope', scenario='real-case')
        self.check('insufficient-evidence', claimed_status='true')
        self.check('insufficient-evidence', record_kind=[])
        self.assertEqual(review_record(None), 'insufficient-evidence')

    def test_source_drift_is_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            p = Path(folder)
            for name in RECEIPT['sources']:
                (p / name).write_bytes(b'not an accepted source')
            with self.assertRaisesRegex(ValueError, 'unpinned body'):
                replay(RECEIPT, p)

    @unittest.skipUnless(os.getenv('CA_LICENCE_ORIGINALS'), 'retained official originals required')
    def test_exact_six_originals(self):
        self.assertEqual(replay(RECEIPT, Path(os.environ['CA_LICENCE_ORIGINALS'])),
                         {'sourceBodiesMatched':6,'hypotheticalRuleImplemented':True,
                          'regulatoryAssessments':0,'currentLicenceAssertions':0})


if __name__ == '__main__':
    unittest.main()
