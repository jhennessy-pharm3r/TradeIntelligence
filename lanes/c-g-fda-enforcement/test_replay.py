import unittest
from replay import LIMIT, reconcile

KEY='Z-2473-2025'
NAME='Diagnostica Stago, Inc.'
COUNTERPART=dict(product_res_number=KEY,res_event_number='97287',recalling_firm=NAME,
                 event_date_initiated='2025-07-21',event_date_posted='2025-08-28',
                 cfres_id='215095',firm_fei_number='2245451')


def payload(**overrides):
    source=dict(recall_number=KEY,event_id='97287',recalling_firm=NAME,product_type='Devices',
                recall_initiation_date='20250721',center_classification_date='20250829',report_date='20250903',
                status='not published',reason_for_recall='not published',openfda={})
    source.update(overrides)
    return dict(meta={'results':dict(skip=0,limit=LIMIT,total=1)},results=[source])


class EnforcementReportCompanion(unittest.TestCase):
    def test_four_dates_and_exact_source_keys_remain_separate(self):
        row=reconcile(KEY,payload(),COUNTERPART)
        self.assertEqual([row[k] for k in ('recall_initiation_date','companion_fda_posted',
                         'center_classification_date_as_reported','enforcement_report_issued')],
                         ['2025-07-21','2025-08-28','2025-08-29','2025-09-03'])
        for withheld in ('2245451','firm_fei_number','status','reason_for_recall','openfda'):
            self.assertNotIn(withheld,str(row))

    def test_name_only_and_cross_record_identity_fail_closed(self):
        for altered in [dict(recall_number='Z-2474-2025'),dict(event_id='97288'),dict(recalling_firm='Other'),
                        dict(recall_initiation_date='20250722'),dict(report_date='20250828'),
                        dict(openfda={'fei_number':['2245451']}),dict(firm_fei_number='2245451')]:
            with self.subTest(altered=altered),self.assertRaises(ValueError):
                reconcile(KEY,payload(**altered),COUNTERPART)

    def test_duplicate_returned_result_is_not_valid(self):
        d=payload()
        d['results']*=2
        with self.assertRaises(ValueError):
            reconcile(KEY,d,COUNTERPART)
