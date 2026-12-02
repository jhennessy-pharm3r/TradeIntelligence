#!/usr/bin/env python3
"""Reconcile a frozen bounded set of ordinary instrument identities from MDALL."""
from hashlib import sha256
from pathlib import Path
from urllib.parse import urlencode, quote
import argparse
import datetime as dt
import json

API = 'https://health-products.canada.ca/api/medical-devices/'
GUIDE = 'https://health-products.canada.ca/api/documentation/mdall-documentation-en.html'
CATALOGUE = 'https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f'
LICENCE = 'https://open.canada.ca/en/open-government-licence-canada'
PRIOR = 'lanes/d-j-ca-mdall/receipt.json'
REVIEW_DATE = '2026-12-02'
PROBES = {
    'destiny-max': 'DESTINY MAX', 'destiny-plus': 'DESTINY PLUS',
    'st-genesi': 'ST GENESIA', 'sta-compact': 'STA COMPACT', 'sta-r-evolution': 'STA-R Evolution',
    'sta-satellite': 'STA Satellite', 'start-max': 'START MAX', 'sthemo': 'STHEMO',
}
# Reviewed exact tuple + exact complete label: no class from title similarity.
SELECT = {
    (63771, 240324): ('destiny-plus', 'AMAX DESTINY PLUS COAGULATION ANALYZER', 131868),
    (82155, 531221): ('destiny-max', 'DESTINY MAX - INSTRUMENT', 131868),
    (14320, 546856): ('sta-compact', 'STA SYSTEM - STA COMPACT INSTRUMENT CLASS 2', 103099),
    (14329, 550269): ('sta-compact', 'STA COAGULATION SYSTEM - STA COMPACT INSTRUMENT CLASS 3', 103099),
    (69138, 217551): ('sta-r-evolution', 'STA-R EVOLUTION SYSTEM - ANALYSER', 103099),
    (72389, 225745): ('sta-r-evolution', 'STA-R EVOLUTION SYSTEM - INSTRUMENT', 103099),
    (81122, 540434): ('sta-satellite', 'STA SATELLITE - ANALYZER', 103099),
    (83441, 543568): ('sta-satellite', 'STA SATELLITE - ANALYZER', 103099),
}
COMPANIES = {103099: 'DIAGNOSTICA STAGO SAS', 131868: 'TCOAG IRELAND LIMITED'}
DEVICE_FIELDS = ['original_licence_no','device_id','trade_name','first_licence_dt','end_date']
LICENCE_FIELDS = ['original_licence_no','company_id','first_licence_status_dt','end_date','last_refresh_dt']
BASELINE = {(14320, 1007616), (14329, 591477), (69138, 812253), (97027, 812253)}


def require(criteria, reason):
    if not criteria:
        raise ValueError(reason)


def exact_keys(obj, fields):
    return {k: obj[k] for k in fields}


def parse_date(value, label, nullable=False):
    if nullable and value is None:
        return
    require(isinstance(value, str) and dt.date.fromisoformat(value).isoformat() == value, label)


def signed_document(root, label, url, set_id):
    file = label + (f'.{set_id}.json' if set_id else '.json')
    body = (root / file).read_bytes()
    return json.loads(body), {'url': url, 'filename': label+'.json', 'bytes': len(body),
                             'sha256': sha256(body).hexdigest()}


def rights_pins(root):
    sources = {}
    for name, url, markers in [
        ('guide', GUIDE, ['Medical Devices Active Licence Listing (MDALL) API', 'first_licence_dt','last_refresh_dt']),
        ('catalogue', CATALOGUE, ['Medical Devices Active Licence Listing (MDALL)',
                                'https://open.canada.ca/en/open-government-licence-canada']),
        ('licensing', LICENCE, ['Contains information licensed under the Open Government Licence – Canada.']),
    ]:
        body = (root / f'{name}.html').read_bytes()
        require(all(x in body.decode('utf-8') for x in markers), f'wrong source guide/rights: {name}')
        sources[name] = {'url': url, 'filename': f'{name}.html', 'bytes': len(body), 'sha256': sha256(body).hexdigest()}
    return sources


def device_projection(d, licence_no, device_id, label):
    require(isinstance(d, dict), 'exact device response not an object')
    result = exact_keys(d, DEVICE_FIELDS)
    require((result['original_licence_no'], result['device_id'], result['trade_name']) ==
            (licence_no, device_id, label), 'exact licence/device/label drift')
    parse_date(result['first_licence_dt'],'device first date')
    parse_date(result['end_date'],'device end date',nullable=True)
    require(result['end_date'] is None or result['end_date'] >= result['first_licence_dt'],
            'reversed device date')
    return result


def licence_projection(row, licence_no, company_id):
    require(isinstance(row,dict), 'exact licence response not an object')
    part = exact_keys(row, LICENCE_FIELDS)
    require((part['original_licence_no'],part['company_id']) == (licence_no, company_id),
            'exact licence/company mismatch')
    for k in ['first_licence_status_dt', 'last_refresh_dt', 'end_date']:
        parse_date(part[k], k, nullable=k=='end_date')
    return part


def company_projection(row, expected):
    part = exact_keys(row,['company_id','company_name'])
    require(part == {'company_id':expected, 'company_name':COMPANIES[expected]}, 'exact filed licence company mismatch')
    return part


def verify_prior(path):
    prior = json.loads(path.read_bytes())
    pairs = {(x['device']['original_licence_no'],x['device']['device_id']) for x in prior['projection']['equipment']}
    require(pairs == BASELINE and not (pairs & SELECT.keys()), 'prior cohort changed/overlaps')


def collect(root, set_id, baseline):
    verify_prior(baseline)
    sources, candidate_rows, probes = {}, {}, []
    suffix='&type=json'
    for label, query in PROBES.items():
        response, sources[label] = signed_document(root,label,API+'device/?device_name='+quote(query)+suffix,set_id)
        require(isinstance(response,list), 'name probe is not an array')
        candidate_rows[label] = response
        probes.append({'query': query,'sourceKey':label,'rows':len(response)})
    companies = []
    for cid in COMPANIES:
        key = f'company-{cid}'
        original, sources[key] = signed_document(root,key,API+f'company/?id={cid}'+suffix,set_id)
        companies.append({**company_projection(original,cid),'sourceKey':key,'locator':'root company object'})
    equipment, claimed = [], set()
    for (ln,did),(probe,label,cid) in sorted(SELECT.items()):
        raw, sources[f'device-{did}'] = signed_document(root,f'device-{did}',API+f'device/?id={did}'+suffix,set_id)
        device = device_projection(raw,ln,did,label)
        rows = candidate_rows[probe]
        indices = [i for i,x in enumerate(rows) if (x['original_licence_no'],x['device_id'])==(ln,did)]
        require(len(indices)==1, 'discovery tuple missing or duplicated')
        index = indices[0]
        require(device_projection(rows[index],ln,did,label)==device, 'discovery and ID response differ')
        require((probe,index) not in claimed,'discovery location reused')
        claimed.add((probe,index))
        parent, sources[f'licence-{ln}'] = signed_document(root,f'licence-{ln}',API+f'licence/?id={ln}&lang=en'+suffix,set_id)
        licence = licence_projection(parent,ln,cid)
        equipment.append({'device':device,'licence':licence,'filedCompanyId':cid,
            'discovery':{'sourceKey':probe,'zeroBasedResultIndex':index},
            'deviceSource':{'sourceKey':f'device-{did}','locator':'root device object'},
            'licenceSource':{'sourceKey':f'licence-{ln}','locator':'root licence object'}})
    screened = sum(len(rows) for rows in candidate_rows.values())
    require(len(equipment)==8 and len({(r['device']['original_licence_no'],r['device']['device_id']) for r in equipment})==8,
            'selection count/drift')
    return {'schemaVersion':1,'publisher':'Health Canada','jurisdiction':'CA','captureDateUtc':REVIEW_DATE,
        'roleGrain':'Company ID in the filed MDALL parent-licence record; not a manufacturer, owner or operating role.',
        'equipmentScope':'Ordinary physical instrument verified by each exact as-filed instrument or analyzer label; no use, risk classification, model or material assessment.',
        'attribution':'Contains information licensed under the Open Government Licence – Canada.',
        'rightsSources':rights_pins(root),'sourcePins':sources,'probes':probes,'companies':companies,'equipment':equipment,
        'coverage':{'nameRequests':len(PROBES),'responseRows':screened,'selectedTupleRows':len(equipment),
            'unselectedResponseRows':screened-len(equipment),'distinctExactCompanyIds':len(companies),
            'priorTupleOverlap':0,'distinctPinnedApiResponses':len(sources)}}


def verify(document, expected):
    require(document==expected, 'pinned original/receipt changed; review a new vintage')


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('originals',type=Path)
    p.add_argument('--set',choices=['1','2'])
    p.add_argument('--baseline',default=Path(PRIOR),type=Path)
    p.add_argument('--check',type=Path)
    a=p.parse_args()
    result=collect(a.originals,a.set,a.baseline)
    if a.check:
        verify(result,json.loads(a.check.read_bytes()))
        print(json.dumps(result['coverage'],sort_keys=True))
    else:
        print(json.dumps(result,indent=2,ensure_ascii=False))
