import json
from pathlib import Path
import unittest

from replay import COMMON, LICENSE, TARGETS, check_control, crosscheck_discovery, pinned, project


def fixture():
    rows = [{**COMMON, 'cfres_id': key, 'product_res_number': ref, 'k_numbers': [application],
             'product_description': 'EXCLUDED-TEXT', 'address_1': 'EXCLUDED-ADDRESS',
             'code_info': 'EXCLUDED-DETAIL'} for key, (ref, application) in TARGETS.items()]
    return {'meta': {'license': LICENSE, 'last_updated': '2026-12-03',
                     'results': {'limit': 20, 'skip': 0, 'total': 3}}, 'results': rows}


class RecallScopeTests(unittest.TestCase):
    def test_exact_product_records_not_three_events(self):
        got = project(fixture())
        receipt = json.loads(Path(__file__).with_name('receipt.json').read_text())
        self.assertEqual(got, receipt['projection']['records'])
        self.assertEqual(1, receipt['projection']['distinctFdaEvents'])
        self.assertEqual(3, receipt['projection']['distinctProductRecallRecords'])
        self.assertNotIn('EXCLUDED', repr(got))

    def test_incomplete_or_different_event_fails(self):
        obj = fixture()
        obj['results'].pop()
        with self.assertRaisesRegex(ValueError, 'not completely represented'):
            project(obj)
        obj = fixture()
        obj['results'][0]['res_event_number'] = '92008'
        with self.assertRaisesRegex(ValueError, 'source scope'):
            project(obj)

    def test_nested_fei_not_substituted_for_firm(self):
        obj = fixture()
        row = obj['results'][1]
        row['openfda'] = {'fei_number': [row.pop('firm_fei_number')]}
        with self.assertRaisesRegex(ValueError, 'nested-only'):
            project(obj)

    def test_duplicates_and_crossed_application_references_fail(self):
        obj = fixture()
        obj['results'][1]['cfres_id'] = obj['results'][0]['cfres_id']
        with self.assertRaisesRegex(ValueError, 'repeated CDRH'):
            project(obj)
        obj = fixture()
        obj['results'][1]['k_numbers'] = obj['results'][0]['k_numbers']
        with self.assertRaisesRegex(ValueError, 'key pairing'):
            project(obj)

    def test_later_or_differently_licensed_data_not_the_same_replay(self):
        obj = fixture()
        obj['meta']['last_updated'] = '2026-12-04'
        with self.assertRaisesRegex(ValueError, 'update vintage'):
            project(obj)
        obj = fixture()
        obj['meta']['license'] = 'https://example.org/unknown'
        with self.assertRaisesRegex(ValueError, 'rights'):
            project(obj)

    def test_new_original_and_upstream_bodies_disallowed(self):
        with self.assertRaisesRegex(ValueError, 'Changed official capture'):
            pinned(b'changed', 7, '0' * 64)
        with self.assertRaisesRegex(ValueError, 'Changed official capture'):
            check_control(b'<html></html>', {})
        with self.assertRaisesRegex(ValueError, 'Upstream discovery pin changed'):
            crosscheck_discovery(b'{}', [])
