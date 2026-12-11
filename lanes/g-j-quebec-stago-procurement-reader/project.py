"""Project only exact public award-supplier observations into notice-level browse records."""
import json,re
from hashlib import sha256
from pathlib import Path
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation
import sys
import unicodedata as ud

def norm(v):
    safe = "".join(c for c in ud.normalize("NFKD", str(v or "").lower()) if not ud.combining(c))
    return " ".join(re.findall(r"[a-z0-9]+", safe))

root=Path(__file__).resolve().parent
pins=json.loads((root/'input-pins.json').read_text())
def checked_input(name):
    witness=pins['inputs'][name]
    b=(root/name).read_bytes()
    assert (len(b),sha256(b).hexdigest())==(witness['bytes'],witness['sha256']), name
    return json.loads(b)
j,x,audit=[checked_input(name) for name in (
    'receipts/json-award-evidence.json','receipts/xml-qualified-evidence.json','receipts/audit-summary.json')]

sources={}
for a in j['sources']+x['sources']:
    sources[a['resource']]={'url':a['url'],'file':a['file'],'capturedOn':a['capturedUtc'][:10],'sha256':a['sha256']}
cases={}
def matched(n,t):
    assert n and t
    assert re.fullmatch(r'[0-9]+',n),n
    return cases.setdefault((n,t), {'noticeNumber':n,'tenderId':t,'titles':[],'buyers':[],'supplierNames':[],
                                      'sourcePortalUrls':[],'awards':{},'legacy':{},'dates':[]})

def add(a,v):
    if v and v not in a:a.append(v)

def parsed_date(d):
    v=(d or '')[:10]
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}',v):
        return date.fromisoformat(v).isoformat()
    return None

def append_money(result,label,v):
    try:
        n=Decimal(str(v))
    except (InvalidOperation,ValueError):
        return
    if not n.is_finite() or n<=0:return
    # Monetary source fields here are cents or whole dollars; don't silently round.
    assert n==n.quantize(Decimal('0.01')), (label,v)
    result.append({'field':label,'cad':format(n,'.2f')})

def group_snapshot(parent,data,locator):
    signature=json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'))
    record=parent.setdefault(signature,data|{'sourceLocators':[]})
    add(record['sourceLocators'],locator)

seen_json=set()
seen_xml=set()
observed_cross={tuple(a) for a in audit['sameNoticeAndTenderAndSellerAcrossFormats']}
computed_cross=set()
json_vendor={}
xml_vendor={}
for g in j['awards']:
    for o in g['observations']:
        m=o['meta']; aw=o['award']; p=re.fullmatch(r'ocds-ec9k95-(\d+)',m['ocid'])
        assert p
        n=p[1]; t=m['tenderId']; case=matched(n,t)
        seen_json.add((n,t))
        add(case['titles'],m['title']); add(case['buyers'],m['buyer'])
        for url in m['portalUrls']:add(case['sourcePortalUrls'],url)
        for name in aw['stagoSupplierNames']:
            add(case['supplierNames'],name)
            json_vendor.setdefault((n,t),set()).add(norm(name))
        data={'sellerNames':aw['stagoSupplierNames'],'awardDate':parsed_date(aw['date']),'awardStatusAsPrinted':aw['status'],
              'contracts':[],'amounts':[]}
        assert aw['supplierCount']==1
        assert aw['value'].get('currency')=='CAD'
        for k,label in [('amount','Award amount'),('totalAmount','Award total field')]:
            append_money(data['amounts'],label,aw['value'].get(k))
        for c in o['linkedContracts']:
            val=[]
            assert not c['value'] or c['value'].get('currency')=='CAD'
            append_money(val,'Reported contract amount',(c['value'] or {}).get('amount'))
            data['contracts'].append({'id':c['id'],'statusAsPrinted':c['status'],'signedDate':parsed_date(c['dateSigned']),
                                      'recordedEndDate':parsed_date((c['period'] or {}).get('endDate')),'amounts':val})
            if c['dateSigned']:add(case['dates'],{'kind':'Contract signed','date':parsed_date(c['dateSigned'])})
        if data['awardDate']:add(case['dates'],{'kind':'Award date','date':data['awardDate']})
        group_snapshot(case['awards'].setdefault(g['awardId'],{}),data,
                       {'resource':m['resource'],'row':m['row'],'releaseId':m['releaseId'],'recordDate':m['releaseDate'],'tags':m['tags']})

for r in x['findings']:
    kind=r['kind']
    if kind=='held-supplier-mention':continue
    f=r['fields']; n=f['numeroseao']; t=f['numero']; case=matched(n,t)
    seen_xml.add((n,t)); seller=(f.get('supplier') or {}).get('nomorganisation') or f.get('nomcontractant')
    add(case['supplierNames'],seller); add(case['titles'],f.get('titre')); add(case['buyers'],f.get('organisme'))
    xml_vendor.setdefault((n,t),set()).add(norm(seller))
    # No inferred URLs from government portal identifiers.
    url=f.get('hyperlienseao')
    if url and url.startswith(('https://www.seao.ca/','https://seao.gouv.qc.ca/')):add(case['sourcePortalUrls'],url)
    if kind=='notice-award':
        data={'kind':'Legacy notice award','seller':seller,'date':parsed_date(f.get('dateadjudication')),
              'publicationDate':parsed_date(f.get('datepublication')),'amounts':[]}
        for k,label in [('montantcontrat','Award contract field'),('montanttotalcontrat','Award total contract field')]:
            append_money(data['amounts'],label,f['supplier'].get(k))
        if data['date']:add(case['dates'],{'kind':'Award date','date':data['date']})
    else:
        data={'kind':'Legacy final-contract entry','seller':seller,'date':parsed_date(f.get('datefinale')),
              'publicationDate':parsed_date(f.get('datepublicationfinale')),'amounts':[]}
        append_money(data['amounts'],'Reported final contract amount',f.get('montantfinal'))
        if data['date']:add(case['dates'],{'kind':'Final-contract date field','date':data['date']})
    group_snapshot(case['legacy'],data,{'resource':r['resource'],'row':r['row'],'member':r['member']})
for n,t in seen_json&seen_xml:
    overlap=json_vendor[n,t]&xml_vendor[n,t]
    assert overlap,(n,t)
    computed_cross.update((n,t,v) for v in overlap)
assert computed_cross==observed_cross
assert (len(seen_json),len(seen_xml),len(cases))==(18,56,69)
assert len({n for n,t in cases})==len(cases)
assert sum(len(v['awards']) for v in cases.values())==22
out=[]
used=set()
for case in cases.values():
    case['awards']=[{'id':k,'versions':list(v.values())} for k,v in sorted(case['awards'].items())]
    case['legacy']=list(case['legacy'].values())
    case['dates'].sort(key=lambda a:(a['date'],a['kind']),reverse=True)
    for row in [*case['legacy'],*(v for a in case['awards'] for v in a['versions'])]:
        used.update(q['resource'] for q in row['sourceLocators'])
    out.append(case)
out.sort(key=lambda a:((a['dates'][0]['date'] if a['dates'] else ''),a['noticeNumber']),reverse=True)
doc={'scope':{'jsonNoticeCount':18,'jsonAwardCount':22,'legacyNoticeCount':56,'crossFormatMatches':5,'browseNoticeCount':69,
              'through':'2026-12-06','sourceStartYear':2009},
     'sources':{r:sources[r] for r in sorted(used)},'notices':out}
encoded=json.dumps(doc,ensure_ascii=False,separators=(',',':'))+'\n'
if sys.argv[1:]==['--check']:
    assert encoded==(root/'runtime.json').read_text(),"runtime projection differs from the pinned inputs"
elif len(sys.argv)==2:
    Path(sys.argv[1]).write_text(encoded)
else:
    raise SystemExit('usage: project.py --check | OUTPUT_JSON')
print(len(out),'notice entries from',len(used),'source packages,',len(encoded.encode()),'bytes')
