import unittest
from replay import Cells, FEI, NAME, LIMIT, project


def row(**overrides):
    return dict({
        'firm_fei_number':FEI,'recalling_firm':NAME,'product_res_number':'Z-1234-2026',
        'res_event_number':'777','cfres_id':'100001','event_date_initiated':'2025-12-15',
        'event_date_posted':'2026-01-14','action':'excluded test prose','recall_status':'excluded status',
        'openfda':{'fei_number':[FEI]}
    },**overrides)


def api(rows,total=None):
    return {'meta':{'results':{'skip':0,'limit':LIMIT,'total':len(rows) if total is None else total}},'results':rows}


class ExactRecallCohort(unittest.TestCase):
    def test_preserve_product_record_group_and_distinct_dated_roles(self):
        out=project(api([row(),row(cfres_id='100002',product_res_number='Z-1235-2026')]))
        self.assertEqual(len(out),2)
        self.assertEqual({r['res_event_number'] for r in out},{'777'})
        self.assertEqual((out[0]['event_date_initiated'],out[0]['event_date_posted']),('2025-12-15','2026-01-14'))
        self.assertNotIn('approval',str(out))
        for omitted in ('action','recall_status','openfda'):
            self.assertNotIn(omitted,out[0])

    def test_direct_fei_not_nested_and_scope_fail_closed(self):
        for case in (row(firm_fei_number='3004737529'),row(recalling_firm='Other'),row(event_date_initiated='2026-01-01'),
                     row(event_date_posted='2025-12-14'),row(cfres_id='')):
            with self.subTest(case=case),self.assertRaises(ValueError):
                project(api([case]))

    def test_duplicate_key_and_unread_page_fail_closed(self):
        for payload in (api([row(),row()]),api([row(),row(product_res_number='Z-1235-2026')]),api([row()],total=2)):
            with self.subTest(payload=payload),self.assertRaises(ValueError):
                project(payload)

    def test_direct_table_handles_omitted_cell_end_without_joining_fields(self):
        p=Cells()
        p.feed('<table><tr><th>FEI Number</th><td>2245451</tr>'
               '<tr><th>Recall Event ID</th><td><a>97287</a></td></tr></table>')
        self.assertEqual(p.values,{'FEI Number':'2245451','Recall Event ID':'97287'})
