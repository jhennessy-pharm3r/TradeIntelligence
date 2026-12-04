import json
from pathlib import Path
import unittest

from replay import FIELDS, LICENSE, compare_prior, dependency, project, raw_pin


def fixture():
    return {
        'meta': {'license': LICENSE, 'last_updated': '2026-12-03', 'results': {'skip': 0, 'limit': 20, 'total': 1}},
        'results': [{**FIELDS, 'excluded_source_field': 'NOT-RETAINED'}],
    }


class HistoricalRoleTests(unittest.TestCase):
    def test_one_fda_record_only_and_allowlisted_fields(self):
        out = project(fixture())
        r = json.loads(Path(__file__).with_name('receipt.json').read_text())
        self.assertEqual(out, r['projection']['historicalReportedRecallingFirmRecord'])
        self.assertEqual((1, 1), (r['projection']['boundedRecallRows'], r['projection']['boundedDistinctFdaEvents']))
        self.assertNotIn('NOT-RETAINED', str(out))

    def test_top_level_exact_authority_fei_never_named_or_nested_match(self):
        for substitution in [{'firm_fei_number': '3004737529'}, {'firm_fei_number': '3008386529'},
                             {'firm_fei_number': None, 'openfda': {'fei_number': ['3005261996']}}]:
            obj = fixture()
            obj['results'][0].update(substitution)
            with self.assertRaisesRegex(ValueError, 'Exact reporting role'):
                project(obj)

    def test_false_reporting_dates_and_event_strictly_rejected(self):
        for wrong in [{'event_date_initiated': '2011-10-07'}, {'event_date_posted': '2011-06-13'},
                      {'res_event_number': '59958'}]:
            obj = fixture()
            obj['results'][0].update(wrong)
            with self.assertRaisesRegex(ValueError, 'Exact reporting role'):
                project(obj)

    def test_incomplete_exact_query_and_source_drift_fail_closed(self):
        obj = fixture()
        obj['meta']['results']['total'] = 2
        with self.assertRaisesRegex(ValueError, 'one bounded record'):
            project(obj)
        obj = fixture()
        obj['meta']['last_updated'] = '2026-12-04'
        with self.assertRaisesRegex(ValueError, 'source vintage'):
            project(obj)
        with self.assertRaisesRegex(ValueError, 'capture changed'):
            raw_pin(b'changed', (7, 'x'))

    def test_one_held_upstream_recall_and_separate_archive_grain(self):
        prior = [json.loads(dependency(k)[1]) for k in ('recalls', 'roster', 'archive')]
        result = compare_prior(*prior)
        self.assertEqual((1, 60, 18), (result['heldDiscoveryRowsNowSourceChecked'],
                                     result['separateUpstreamManufacturerOccurrencesNotRecounted'],
                                     result['separateUpstreamArchiveMonthsNotRecounted']))
        target = next(r for r in prior[0]['records'] if r['sourceKey'] == 'recall:Z-0030-2012')
        target['targetRecord'] = 'SYNTHETIC-DUPLICATE'
        with self.assertRaisesRegex(ValueError, 'unique exact held row'):
            compare_prior(*prior)
