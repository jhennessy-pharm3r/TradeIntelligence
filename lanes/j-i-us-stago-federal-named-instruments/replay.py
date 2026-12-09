"""Pin 13 original USAspending descriptions and reproduce narrow model wording."""
from datetime import date
from decimal import Decimal
from hashlib import sha256
import argparse
import json
from pathlib import Path
import re

HERE=Path(__file__).resolve().parent
APP=HERE.parents[1]/'src/organization-procurement/us-stago-named-awards.json'
UEI='ND7MY2A4ZUE9'
# Model phrases are classified by printed wording, not identifiers or inferred variants.
CLASS={
    '36C25624P0485': (['STA COMPACT MAX'],'Equipment relocation and verification','RELOCATION'),
    '36C26123F0023': (['STA-R MAX'],'Analyzer named','ANALYZER'),
    '36C26124N0179': (['STA COMPACT MAX ANALYZER WITH CAP PIERCING'],'Cost per reportable result','CPRR'),
    '36C26125N0222': (['STA COMPACT MAX WITH CAP PIERCING'],'Analyzer named','CAP PIERCING'),
    '75D30121P10686': (['STAR MAX','STA-R EVOLUTION'],'Equipment maintenance','MAINTENANCE'),
    '75F40122P00041': (['STA COMPACT MAX'],'Analyzer and post-warranty maintenance','POST-WARRANTY MAINTENANCE'),
    '75N90024P00208': (['STAR MAX'],'Post-warranty service','POST WARRANTY SERVICE'),
    '75N93025P00152': (['STA COMPACT MAX'],'Equipment maintenance','MAINTENANCE'),
    'HT001423F0142': (['STA COMPACT MAX W/CAP'],'Cost per test','COST PER TEST'),
    'N0018925PZ233': (['STA COMPACT MAX'],'Preventive maintenance','PM ON'),
    'N0018926FB029': (['STA COMPACT MAX'],'Disposables and reagents','DISPOSABLES AND REAGENTS'),
    'N3239823P0700': (['STA COMPACT MAX'],'Basic equipment service','BASIC SERVICE'),
    'W81K0225FA128': (['STA R MAX','STA COMPACT MAX'],'Instruments and supplies priced per result','COST PER REPORTABLE RESULT'),
}

def read_pin(path,pin):
    raw=path.read_bytes()
    assert len(raw)==pin['bytes'] and sha256(raw).hexdigest()==pin['sha256']
    return json.loads(raw,parse_float=Decimal)

def minor(amount):
    v=Decimal(amount)*100
    assert v==v.to_integral_value()
    return int(v)

def verify(folder):
    receipt=json.loads((HERE/'original-receipt-narrow.json').read_bytes())
    assert len(receipt['rows'])==len(CLASS)==13 and receipt['transactionCount']==47
    assert not receipt['partlyReviewed']
    data=[]
    for r in receipt['rows']:
        key=r['generatedId']
        a=read_pin(folder/f'{key}.award.json',r['awardPin'])
        t=read_pin(folder/f'{key}.tx.json',r['transactionPin'])
        assert a['generated_unique_award_id']==key and a['recipient']['recipient_uei']==UEI
        assert a['piid']==r['award'] and (a['total_outlay'] is None)==r['outlayAbsent']
        assert not t['page_metadata']['hasNext'] and len(t['results'])==r['actionCount']
        assert sum(minor(x['federal_action_obligation']) for x in t['results'])==minor(a['total_obligation'])==r['obligationCents']
        phrases, label, guard=CLASS[r['award']]
        text=a['description'].upper()
        assert guard in text and all(re.search(r'(?<![A-Z0-9])'+re.escape(word)+r'(?![A-Z0-9])',text) for word in phrases)
        assert date.fromisoformat(a['date_signed']).isoformat()==a['date_signed']
        instance=dict(id=a['piid'],awardDate=a['date_signed'],namedModels=phrases,context=label,
                      agency=a['awarding_agency']['toptier_agency']['name'],commitmentCents=minor(a['total_obligation']),
                      source='https://www.usaspending.gov/award/'+key+'/')
        if a['piid']=='W81K0225FA128':
            assert 'IN SUPPORT OF THE CORE LABORATORY, DEPARTMENT OF PATHOLOGY AT MADIGAN ARMY MEDICAL CENTER' in text
            instance['namedFacility']={'facility':'Madigan Army Medical Center','unit':'Core Laboratory, Department of Pathology'}
        data.append(instance)
    assert len({r['id'] for r in data})==13
    result=json.dumps(dict(capturedOn='2026-12-09',awards=data),indent=2)+'\n'
    assert not re.search(r'SN:|address|phone|[@]',result,re.I)
    return result

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('capture',type=Path)
    p.add_argument('--out',type=Path)
    args=p.parse_args()
    result=verify(args.capture)
    if args.out:
        args.out.write_text(result)
    else:
        assert APP.read_text()==result
    print('Thirteen award descriptions and 47 funding actions verified.')
