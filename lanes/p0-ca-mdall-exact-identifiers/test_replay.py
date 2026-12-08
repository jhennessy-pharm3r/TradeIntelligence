from hashlib import sha256
import json
from pathlib import Path
import tempfile
import unittest

from replay import TARGETS,reconcile


class ReplayTest(unittest.TestCase):
    def fixtures(self, root, mutate=None):
        src={f'device-{i}':[dict(device_id=i,original_licence_no=l,device_identifier=s,
                            first_licence_dt='2014-01-01',end_date='2015-11-03')]
             for i,(l,_,s) in TARGETS.items()}
        src.update({'us-di':{'gudid':{'device':{'brandName':'KC® 4 Delta',
                    'companyName':'TCOAG IRELAND LIMITED','versionModelNumber':'N04000','catalogNumber':None}}},
                    'ca-us-di':[],
                    'catalogue-7014':'<h1><span>PLT VASP/P2Y12</span></h1><div class="field__label">Reference</div><div class="field__item">7014</div>',
                    'catalogue-7502':'<span class="ref">7502</span><a href="/exact">CY-QUANT VASP/P2Y12</a>'})
        cohort=dict(selectedExactLicenceRows=[dict(original_licence_no=l,company_id=c) for l,c,_ in TARGETS.values()],
                    selectedExactDeviceRows=[dict(device_id=i,original_licence_no=l,trade_name='Fixture',
                        first_licence_dt='2014-01-01',end_date='2015-11-03') for i,(l,_,_) in TARGETS.items()])
        if mutate:
            mutate(src,cohort)
        pins={}
        for k,value in src.items():
            raw=(value if isinstance(value,str) else json.dumps(value)).encode()
            for n in (1,2):
                (root/f'{k}.{n}').write_bytes(raw)
            pins[k]=dict(bytes=len(raw),sha256=sha256(raw).hexdigest())
        return pins,cohort

    def test_keeps_model_and_udi_separate(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            pins,c=self.fixtures(root)
            x=reconcile(pins,c,root)
            self.assertEqual(x['commonModelString']['literal'],'N04000')
            self.assertEqual(x['commonModelString']['usPrimaryDi'],'05391521421012')
            self.assertEqual(x['commonModelString']['canadaLiteralUsDiResults'],0)
            self.assertEqual([r['labelIdentifier'] for r in x['mdallIdentifierRows']],['N04000','7502','7014'])

    def test_rejects_wrong_parent_and_edition_match(self):
        for mutate in (lambda s,c:s['device-214096'][0].update(original_licence_no=92654),
                       lambda s,c:s.update({'catalogue-7502':s['catalogue-7502'].replace('7502','7503')})):
            with tempfile.TemporaryDirectory() as d:
                root=Path(d)
                pins,c=self.fixtures(root,mutate)
                with self.assertRaises(ValueError):
                    reconcile(pins,c,root)

    def test_rejects_changed_date(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            pins,c=self.fixtures(root,lambda s,c:s['device-794716'][0].update(end_date=None))
            with self.assertRaisesRegex(ValueError,'dates changed'):
                reconcile(pins,c,root)

    def test_rejects_new_ca_udi_result(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            pins,c=self.fixtures(root,lambda s,c:s['ca-us-di'].append({'device_identifier':'05391521421012'}))
            with self.assertRaisesRegex(ValueError,'no longer a bounded empty'):
                reconcile(pins,c,root)

    def test_rejects_duplicate_read_drift(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            pins,c=self.fixtures(root)
            f=root/'device-214096.2'
            f.write_bytes(f.read_bytes()+b' ')
            with self.assertRaisesRegex(ValueError,'pin disagree'):
                reconcile(pins,c,root)
