import json
from pathlib import Path
import tempfile
import unittest

from replay import CONTROL, FEI, OLDER, PIN, compare, decision, read


def listing(app, k='1'):
    return {'REG_KEY':k, 'REGISTRATION_LISTING_ID':'2', 'KEY_VAL':'3', 'PREMARKET_SUBMISSION_NUMBER':app}


class Boundaries(unittest.TestCase):
    def setUp(self):
        self.reg=[(2,{'FEI_NUMBER':FEI,'ADDRESS_TYPE_ID':'F','NAME':'DSRV, INC.','REG_KEY':'1'})]
        self.role=[(3,{'REG_KEY':'1','REGISTRATION_LISTING_ID':'2','ESTABLISHMENT_TYPE_ID':'5'})]

    def test_positive_control_is_separate_from_older_decision(self):
        result=compare(self.reg,[(2,listing(CONTROL))],self.role)
        self.assertEqual(result['olderExactRowsInWeeklyFile'],0)
        self.assertEqual(result['positiveControl']['application'],CONTROL)

    def test_new_exact_older_match_requires_review(self):
        with self.assertRaisesRegex(ValueError,'requires review'):
            compare(self.reg,[(2,listing(CONTROL)),(3,listing(OLDER,'89'))],self.role)

    def test_wrong_facility_positive_control_fails_closed(self):
        with self.assertRaisesRegex(ValueError,'exact FDA registration'):
            compare(self.reg,[(2,listing(CONTROL,'4'))],self.role)

    def test_literal_legacy_applicant_is_not_silently_normalized(self):
        name,title,date,display=PIN[CONTROL][2]
        row={'k_number':CONTROL,'applicant':name,'device_name':title,
             'decision_date':date,'decision_code':'SESE','product_code':'GIR'}
        html=f'<p>510(k) Number {CONTROL} Device Name {title} Applicant {name} Decision Date {display}</p>'.encode()
        self.assertEqual(decision(CONTROL,html,json.dumps({'results':[row]}))['applicant'],name)
        with self.assertRaisesRegex(ValueError,'data mismatch'):
            decision(CONTROL,html,json.dumps({'results':[row|{'applicant':'Gradipore , Ltd.'}]}))

    def test_drift_is_not_silently_replayed(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'record'
            p.write_text('changed')
            with self.assertRaisesRegex(ValueError,'requalify'):
                read(p,'0'*64)
