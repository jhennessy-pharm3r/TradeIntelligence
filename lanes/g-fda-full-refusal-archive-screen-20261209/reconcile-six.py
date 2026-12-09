import csv,hashlib,io,json,re,sqlite3,sys
from datetime import datetime
from pathlib import Path
from zipfile import ZipFile
old, recent, meta=map(Path,sys.argv[1:4])
assert hashlib.sha256(meta.read_bytes()).hexdigest()=='95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89'
source=json.loads(meta.read_text())['history']; scope=[r['fei'] for r in source['exactFeis']+source['candidateFeis']]
fwd=json.loads((recent/'screen.json').read_text()); ir=fwd['archive']
pins=[(old/(p['period']+'.repeat.zip'),p['period'],p['member'],p['zipSha256'],p['uniqueSourceLineKeys'],p['firstRefusalDate'],p['lastRefusalDate']) for p in json.loads((old/'pre2014-screen.json').read_text())['pins']]
pins += [(recent/(p['period']+'.repeat.zip'),p['period'],p['member'],p['zipSha256'],p['uniqueSourceLineKeys'],p['firstRefusalDate'],p['lastRefusalDate']) for p in json.loads((recent/'historical-screen.json').read_text())['pins']]
pins += [(recent/'repeat.zip','2024-Nov2026',ir['member'],ir['zipSha256'],fwd['rows'],fwd['recordedFirstDate'],fwd['recordedLastDate'])]
c=sqlite3.connect(':memory:')
c.execute('create table entries (d text not null, f text not null, n text not null, r text not null, k text not null unique, v text not null, product text not null, description text not null)')
for f,v,member,sha,count,lo,hi in pins:
 assert hashlib.sha256(f.read_bytes()).hexdigest()==sha
 with ZipFile(f) as z,z.open(member) as stream:
  rd=csv.reader(io.TextIOWrapper(stream,encoding='utf-8-sig',newline=''))
  idx={key:i for i,key in enumerate(next(rd))}
  def rows():
   for vals in rd:
    def value(k):return vals[idx[k]].strip()
    day=datetime.strptime(value('REFUSAL_DATE'),'%d-%b-%y').date().isoformat()
    k=hashlib.sha256('|'.join([value(k) for k in ('ENTRY_NUM','RFRNC_DOC_ID','LINE_NUM','LINE_SFX_ID')]+[day]).encode()).hexdigest()
    f=value('MFG_FIRM_FEI_NUM'); n=value('LGL_NAME'); r=value('ISO_CNTRY_CODE')
    yield day,f,n,r,k,v,value('PRODUCT_CODE') if 'PRODUCT_CODE' in idx else '',value('PRDCT_CODE_DESC_TEXT') if 'PRDCT_CODE_DESC_TEXT' in idx else ''
  c.executemany('insert into entries values (?,?,?,?,?,?,?,?)',rows())
 assert c.execute('select count(*),min(d),max(d) from entries where v=?',(v,)).fetchone()==(count,lo,hi), v
key=lambda k:'fda-refusal-line-'+k[:20]
exact=[{'date':d,'manufacturerFei':f,'manufacturerNameAsFiled':n,'manufacturerCountryAsFiled':cc,'canonicalKey':key(k)} for d,f,n,cc,k in c.execute('select d,f,n,r,k from entries where f in ('+','.join('?' for _ in scope)+') order by d',scope)]
assert [p['canonicalKey'] for p in exact]==['fda-refusal-line-ee838b169652dd678ca0','fda-refusal-line-ca5a98fe036e92e7ea23']
unverified=[{'date':d,'manufacturerFei':f,'manufacturerNameAsFiled':n,'manufacturerCountryAsFiled':cc,'heldKey':key(k),'productCodeAsFiled':code,'productDescriptionAsFiled':desc} for d,f,n,cc,k,code,desc in c.execute("select d,f,n,r,k,product,description from entries where f='3003167630' order by d")]
assert len(unverified)==1 and unverified[0]['heldKey']=='fda-refusal-line-97e0a37dc0228c58e97e'
n,lo,hi=c.execute('select count(*),min(d),max(d) from entries').fetchone()
result={'archiveVintages':len(pins),'distinctLineKeys':n,'dates':[lo,hi], 'exactScopeManufacturingFeiMatches':exact,'heldNameLead':unverified[0],'selectedManufacturerFeis':10,'candidateManufacturerFeis':30,'scope':'Six disjoint FDA published archive snapshots; reported manufacturer fields only, no shipment universe, corporate relationship, authorized importer, or market status inferred.'}
print(json.dumps(result,ensure_ascii=False,indent=2));(old/'six-archive-reconciliation.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
