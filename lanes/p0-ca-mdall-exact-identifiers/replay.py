"""Reconcile three exact filed identifiers using paired public originals."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re

TARGETS={214096:(68819,131868,'N04000'),597760:(92654,138033,'7502'),794716:(93112,138033,'7014')}
DI='05391521421012'


def require(ok,reason):
    if not ok:
        raise ValueError(reason)


def reconcile(pins, cohort, originals):
    def read(key):
        meta=pins[key]
        first,second=((originals/f'{key}.{i}').read_bytes() for i in (1,2))
        require(first==second and len(first)==meta['bytes'] and sha256(first).hexdigest()==meta['sha256'],
                f'{key}: original bodies or pin disagree')
        return first

    parents={r['original_licence_no']:r for r in cohort['selectedExactLicenceRows']}
    rows=[]
    for i,(parent,cid,identifier) in sorted(TARGETS.items()):
        api=json.loads(read(f'device-{i}'))
        require(isinstance(api,list) and len(api)==1,f'{i}: not a single exact filed row')
        r=api[0]
        require((r['device_id'],r['original_licence_no'],r['device_identifier'])==(i,parent,identifier),
                f'{i}: exact identifier or parent changed')
        require(parents[parent]['company_id']==cid,f'{i}: wrong parent company')
        prior=[d for d in cohort['selectedExactDeviceRows'] if (d['original_licence_no'],d['device_id'])==(parent,i)]
        require(len(prior)==1,f'{i}: missing or duplicated exact prior device')
        prior=prior[0]
        require((r['first_licence_dt'],r['end_date'])==(prior['first_licence_dt'],prior['end_date']),
                f'{i}: identifier and device dates changed; review separately')
        rows.append(dict(licence=parent,device=i,filedCompanyId=cid,filedDeviceLabel=prior['trade_name'],
                         labelIdentifier=identifier,identifierAdded=r['first_licence_dt'],
                         identifierEnded=r['end_date']))
    d=json.loads(read('us-di'))['gudid']['device']
    require((d['brandName'],d['companyName'],d['versionModelNumber'],d['catalogNumber'])==
            ('KC® 4 Delta','TCOAG IRELAND LIMITED','N04000',None),'US original fields changed')
    empty=json.loads(read('ca-us-di'))
    require(empty==[],'Canada identifier query is no longer a bounded empty result')
    plt=read('catalogue-7014').decode()
    cqt=read('catalogue-7502').decode()
    require(re.search(r'<h1\b[^>]*><span[^>]*>PLT VASP/P2Y12</span>',plt) and
            re.search(r'<div class="field__label">Reference</div>\s*<div class="field__item">7014</div>',plt),
            'PLT publisher title or reference not found')
    require(re.search(r'<span class="ref">7502</span>\s*<a [^>]*>CY-QUANT VASP/P2Y12</a>',cqt),
            'CY-QUANT exact catalogue reference not found')
    return dict(capturedUtc='2026-12-08',mdallIdentifierRows=rows,
        commonModelString=dict(literal='N04000',canadianLicence=68819,usPrimaryDi=DI,
        usModelField=d['versionModelNumber'],usCatalogueField=d['catalogNumber'],
        usLabeler=d['companyName'],canadaLiteralUsDiResults=len(empty)),
        catalogueReferenceMatches=[dict(licence=92654,reference='7502',locator='catalogue-7502'),
                                   dict(licence=93112,reference='7014',locator='catalogue-7014')])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('cohort',type=Path)
    p.add_argument('originals',type=Path)
    p.add_argument('--check',action='store_true')
    a=p.parse_args()
    lane=Path(__file__).resolve().parent
    receipt=reconcile(json.loads((lane/'pins.json').read_bytes()),json.loads(a.cohort.read_bytes()),a.originals)
    if a.check:
        require(receipt==json.loads((lane/'receipt.json').read_bytes()),'normalized receipt changed')
        print('7 byte-identical endpoint pairs; 3 original Canada tuples; 1 common model string; 2 exact catalogue reference matches')
    else:
        print(json.dumps(receipt,ensure_ascii=False,indent=2))
