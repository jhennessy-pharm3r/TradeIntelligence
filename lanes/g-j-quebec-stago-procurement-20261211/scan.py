import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata as ud
from collections import Counter, defaultdict


def norm(v):
    safe = ''.join(c for c in ud.normalize('NFKD', str(v or '').lower()) if not ud.combining(c))
    return ' '.join(re.findall(r'[a-z0-9]+',safe))


def exact_alias(v):
    return bool(re.fullmatch(r'(?:diagnostica )?stago(?: canada)?(?: ltee| ltd| inc| inc corporation| limited| limitee)?',norm(v)))


def each_scan(directory: Path, require_all=False):
    lines=[l.split('\t') for l in (directory/'scan-plan.tsv').read_text().splitlines()]
    repeated=Counter(n for _,n,_,_ in lines)
    receipts=[]
    sightings=[]
    holds=[]
    excluded=[]
    missing=[]
    quarantines=[]
    for resource,name,cap,url in lines:
        serial=f'{resource}--{name}' if repeated[name]>1 else name
        f=directory/serial
        if not f.exists():
            missing.append(serial)
            continue
        b=f.read_bytes()
        assert len(b)==int(cap), serial
        try:
            doc=json.loads(b)
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            quarantines.append({'resource':resource,'file':serial,'url':url,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),
                                'reason':'publisher response is not valid JSON','error':str(exc)})
            continue
        assert doc.get('license','').endswith('#cc-by'),serial
        items=doc['releases']
        when=(directory/(serial+'.time')).read_text().strip()
        receipts.append({'resource':resource,'file':serial,'url':url,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),
                         'publisherDate':doc.get('publishedDate'),'capturedUtc':when,'releases':len(items)})
        for ordinal,x in enumerate(items,1):
            t=x.get('tender') or {}
            a=x.get('awards') or []
            c=x.get('contracts') or []
            buyer=(x.get('buyer') or {}).get('name')
            meta={'resource':resource,'row':ordinal,'ocid':x.get('ocid'),'releaseId':x.get('id'),'releaseDate':x.get('date'),
                  'tags':x.get('tag',[]),'buyer':buyer,'title':t.get('title'),'tenderId':t.get('id'),
                  'portalUrls':[doc.get('url') for doc in (t.get('documents') or []) if (doc.get('url') or '').startswith('https://seao.gouv.qc.ca/')],
                  'method':t.get('procurementMethodDetails'),'tenderStart':(t.get('tenderPeriod') or {}).get('startDate')}
            awarded=False
            for y in a:
                printed=[v.get('name') for v in (y.get('suppliers') or [])]
                known=[n for n in printed if exact_alias(n)]
                other=[n for n in printed if n and 'stago' in norm(n).split() and not exact_alias(n)]
                if other:
                    holds.append({'meta':meta,'award':y.get('id'),'reason':'unqualified seller spelling','sellerNames':other})
                if known:
                    assert x.get('ocid') and y.get('id')
                    awarded=True
                    linked=[{k:z.get(k) for k in ('id','awardID','status','dateSigned','value','period')} for z in c if z.get('awardID')==y.get('id')]
                    sightings.append({'meta':meta,'award':{**{k:y.get(k) for k in ('id','status','date','value')},'stagoSupplierNames':known,'supplierCount':len(printed)},'linkedContracts':linked,
                                       'classifications':[i.get('classification') for i in (t.get('items') or []) if i.get('classification')]})
            if not awarded and ('stago' in norm(t.get('title')).split() or any('stago' in norm(p.get('name')).split() for p in (x.get('parties') or []))):
                excluded.append({'meta':meta,'reason':'title or parties only; no exact Stago award supplier'})
    if require_all: assert not missing,missing
    grouped=defaultdict(list)
    for y in sightings: grouped[y['meta']['ocid'],y['award']['id']].append(y)
    return {'sources':receipts,'missing':missing,'quarantines':quarantines,'releaseRows':sum(x['releases'] for x in receipts),'rawAwardSightings':len(sightings),
            'distinctOcidAwardPairs':len(grouped),'awards':[{'ocid':k[0],'awardId':k[1],'observations':v} for k,v in sorted(grouped.items())],
            'heldSupplierSpellings':holds,'otherMentionsNotAwardedToStago':excluded}

if __name__=='__main__':
    p=Path(sys.argv[1])
    print(json.dumps(each_scan(p,'--require-all' in sys.argv),ensure_ascii=False,indent=2))
