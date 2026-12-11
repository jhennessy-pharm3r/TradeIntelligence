from pathlib import Path
from html import unescape
import hashlib
import json
import re
import sys

ROOT=Path(sys.argv[1]) if __name__=="__main__" else None

def sha(b):
    return hashlib.sha256(b).hexdigest()
def original(a,b,digest):
    data=(ROOT/a).read_bytes()
    assert data==(ROOT/b).read_bytes() and sha(data)==digest
    for x in (a,b):
        paths=(ROOT/(x+'.status'),(ROOT/x).with_suffix('.status'))
        assert next(t for t in paths if t.exists()).read_text().split()[0]=='200'
    return data
def text(data):
    return ' '.join(unescape(re.sub(r'<[^>]+>', ' ',data.decode('utf-8',errors='replace'))).split())
event='c38552d5ed2bd688de488c0d3283245119659d98a58c31a74bda5aaafab95f28'
detail='cebe0825f13e17f7dcd75043f05fe96a58cf8a2b99317eb5f29b0400dfe17031'
primary='5c64da3fe971051e582e097389e987e4ea78f8991d4a42bb7c7c897c683cafdf'
j=json.loads(original('a-79292.json','b-79292.json',event))
assert j['meta']['results']['total']==len(j['results'])==4
html=text(original('rec-161826-a.html','rec-161826-b.html',detail))
for s in ('Recall Number Z-1066-2018','Recall Event ID 79292','K922040','(ref.00374)','Quantity in Commerce 1636 Kits','Date Initiated by Firm October 25, 2017','Create Date March 15, 2018'):
    assert s in html,s
p=text(original('K922040-a.html','K922040-b.html',primary))
for s in ('510(k) Number K922040','NEOPLASTINE CI PLUS','American Bioproducts Co.','Date Received 05/01/1992','Decision Date 06/23/1992'):
    assert s in p,s
prior=((ROOT/'prior-80826.json') if len(sys.argv)<3 else Path(sys.argv[2])).read_bytes()
assert sha(prior)=='911cff467bf87f148c4d1c04d59712d22ff3f0e2cd0c5203e7deb340d7ae3e2c'
july=json.loads(prior)
olderLotCodes=set()
items={}
for row in j['results']:
    assert str(row['event_id'])=='79292' and row['recall_initiation_date']=='20171025'
    assert row['report_date']=='20180321' and row['classification']=='Class II' and row['distribution_pattern']=='Nationally'
    ref=re.search(r'\(ref\.\s*(\d{5})\)',row['product_description'],re.I)[1]
    lots=re.findall(r'Lot\s*:?\s*([A-Z0-9]+)\s*\(Exp:\s*([\d -]+)\)',row['code_info'])
    assert len(lots)==row['code_info'].count('Exp:') and len(set(lots))==len(lots)
    olderLotCodes.update(x[0] for x in lots)
    quantity=row['product_quantity'].strip()
    assert quantity==('1636 Kits' if ref=='00374' else '')
    def parsed_month(value):
        fields=re.sub(r"\s+","",value).split("-")
        assert len(fields)==2
        y,m=fields if len(fields[0])==4 else fields[::-1]
        assert len(y)==4 and y.isdigit() and len(m)==2 and 1<=int(m)<=12
        return {"printed":value.strip(),"month":f"{y}-{m}"}
    lot_records=[{"lot":lot,"expiry":parsed_month(exp)} for lot,exp in lots]
    items[ref]={'recall':row['recall_number'],'reportedKits':1636 if quantity else None,'lotCount':len(lots),'lots':lot_records}
assert sorted(items)==['00374','00375','00605','00606']
assert set(items).isdisjoint(july['recordsByRef'])
assert len(olderLotCodes)==sum(x['lotCount'] for x in items.values())==15
assert olderLotCodes.isdisjoint(set().union(*(r['lots'] for r in july['recordsByRef'].values())))
print(json.dumps({'event':'79292','referenceCount':len(items),'items':items,'start':'2017-10-25','openFdaReport':'2018-03-21','sourceCreateZ1066':'2018-03-15','distinctLiteralLots':len(olderLotCodes),'exactRefOrLotOverlapWithJuly80826':False,'quantityScope':'Z-1066-2018 only','shipmentEvidenceAdmitted':False,'samePremarketNumberIsNotSameCatalogueNumber':True,'pins':{'event':event,'detailZ1066':detail,'premarketK922040':primary}},sort_keys=True,indent=2))
