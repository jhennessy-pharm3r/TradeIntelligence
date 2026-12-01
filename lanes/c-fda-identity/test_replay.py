import unittest
from replay import FIELDS, project


def row(fei, kind='F', name='Company, Inc.'):
    r = dict.fromkeys(FIELDS.values(), '')
    r.update(FEI_NUMBER=fei, ADDRESS_TYPE_ID=kind, REGISTRATION_NUMBER='321', REG_KEY='5', NAME=name,
             ADDRESS_LINE_1='123 Example St', CITY='Example City', ISO_COUNTRY_CODE='US',
             REG_EXPIRY_DATE_YEAR='2027')
    return r


class ExactFacilityTest(unittest.TestCase):
    def test_exact_fei_not_name_or_registration_and_no_site_merge(self):
        p = project([row('321'), row('111'), row('112')], {'111', '112', '987'})
        self.assertEqual([r['fei'] for r in p['rows']], ['111', '112'])
        self.assertEqual(p['unresolved_feis'], ['987'])
        self.assertEqual(p['rows'][0]['registration_number'], '321')
        self.assertEqual(p['rows'][0]['logical_record_including_header'], 3)

    def test_matching_agent_row_is_not_published(self):
        p = project([row('111','U','Withheld'),row('111'),row('112','U','Withheld')], {'111','112'})
        self.assertEqual((p['matching_U_rows_excluded'],p['admitted_distinct_feis']), (2,1))
        self.assertEqual(p['unresolved_feis'], ['112'])
        self.assertNotIn('Withheld', str(p))

    def test_duplicate_unknown_type_and_incomplete_fail_closed(self):
        for rows in ([row('111'),row('111')], [row('111','X')], [dict(row('111'),ADDRESS_LINE_1='')]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                project(rows, {'111'})
