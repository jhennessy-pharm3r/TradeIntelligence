import json
import os
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from replay import (BASELINE, SELECT, collect, device_projection, licence_projection,
                    company_projection, verify, verify_prior)

PIN = json.loads(Path(__file__).with_name('receipt.json').read_text())
PATH = os.getenv('MDALL_OTHER_ORIGINALS')
PRIOR = os.getenv('MDALL_OTHER_BASELINE','lanes/d-j-ca-mdall/receipt.json')


class Replay(unittest.TestCase):
    def test_minimum_exact_grain_and_reconciliation(self):
        self.assertEqual(PIN['coverage'],{
            'nameRequests':8,'responseRows':99,'selectedTupleRows':8,
            'unselectedResponseRows':91,'distinctExactCompanyIds':2,
            'priorTupleOverlap':0,'distinctPinnedApiResponses':26,
        })
        keys={(r['device']['original_licence_no'],r['device']['device_id']) for r in PIN['equipment']}
        self.assertEqual(keys,set(SELECT))
        self.assertFalse(keys & BASELINE)
        companies={x['company_id']:x['company_name'] for x in PIN['companies']}
        self.assertEqual(companies,{103099:'DIAGNOSTICA STAGO SAS',131868:'TCOAG IRELAND LIMITED'})
        self.assertEqual([r['filedCompanyId'] for r in PIN['equipment']].count(103099),6)
        for r in PIN['equipment']:
            self.assertEqual(set(r['device']),{'original_licence_no','device_id','trade_name','first_licence_dt','end_date'})
            self.assertEqual(set(r['licence']),{'original_licence_no','company_id','first_licence_status_dt','end_date','last_refresh_dt'})
            self.assertEqual(r['device']['original_licence_no'],r['licence']['original_licence_no'])
            self.assertEqual(r['filedCompanyId'],r['licence']['company_id'])
            self.assertEqual(r['licence']['last_refresh_dt'],'2026-12-01')

    def test_same_name_not_same_device_or_parent_and_nullable_removals(self):
        A,B=[r for r in PIN['equipment'] if r['device']['trade_name']=='STA SATELLITE - ANALYZER']
        self.assertNotEqual(A['device']['device_id'],B['device']['device_id'])
        self.assertNotEqual(A['device']['original_licence_no'],B['device']['original_licence_no'])
        self.assertNotEqual(A['device']['end_date'],B['device']['end_date'])
        self.assertEqual(sum(r['device']['end_date'] is None for r in PIN['equipment']),1)
        self.assertEqual(sum(r['licence']['end_date'] is None for r in PIN['equipment']),6)

    def test_wrong_or_unreviewed_id_and_noninstrument_label_fail(self):
        d=deepcopy(PIN['equipment'][0]['device'])
        ln,did,label=(d[k] for k in ('original_licence_no','device_id','trade_name'))
        self.assertEqual(device_projection(d,ln,did,label),d)
        for patch in [{'device_id':0},{'original_licence_no':0},{'trade_name':'Instrument package'}, {'trade_name':'Software'}]:
            with self.assertRaisesRegex(ValueError,'device/label drift'):
                device_projection({**d,**patch},ln,did,label)
        with self.assertRaisesRegex(ValueError,'reversed device date'):
            device_projection({**d,'end_date':'1900-01-01'},ln,did,label)

    def test_parent_and_company_roles_fail_closed(self):
        once=PIN['equipment'][0]
        l,c=once['licence']['original_licence_no'],once['filedCompanyId']
        with self.assertRaisesRegex(ValueError,'licence/company mismatch'):
            licence_projection({**once['licence'],'company_id':131868},l,c)
        with self.assertRaisesRegex(ValueError,'licence company mismatch'):
            company_projection({'company_id':131868,'company_name':'TCOAG LIMITED'},131868)
        with self.assertRaisesRegex(ValueError,'prior cohort changed/overlaps'):
            with TemporaryDirectory() as d:
                f=Path(d)/'prior.json'
                f.write_text('{"projection":{"equipment":[{"device":{"original_licence_no":14320,"device_id":546856}}]}}')
                verify_prior(f)

    def test_changed_original_digest_not_accepted_even_with_same_projection(self):
        changed=deepcopy(PIN)
        changed['sourcePins']['sta-satellite']['sha256']='a'*64
        with self.assertRaisesRegex(ValueError,'pinned original/receipt changed'):
            verify(changed,PIN)

    @unittest.skipUnless(PATH,'set MDALL_OTHER_ORIGINALS to replay the two reviewed capture sets')
    def test_exact_original_sets(self):
        for set_id in ('1','2'):
            verify(collect(Path(PATH),set_id,Path(PRIOR)),PIN)
