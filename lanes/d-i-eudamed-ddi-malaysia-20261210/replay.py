"""Match two exact sthemO references to separate public MDA register records."""
import csv
import gzip
import hashlib
from html import unescape
import json
from pathlib import Path
import re
import sys

bulk,root=map(Path,sys.argv[1:3])
def pin(path):
    with path.open('rb') as f:
        return {'bytes':path.stat().st_size,'sha256':hashlib.file_digest(f,'sha256').hexdigest()}
def plain(s):return ' '.join(unescape(re.sub('<[^>]+>',' ',s)).split())
eu=pin(bulk)
assert eu=={'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
manufacturer='FR-MF-000017089'
expected={
 '01234':('03607450012347','36074509DDI00054J','sthemO DDi M','1','105945','IVDC2498724-186850','17/10/2024','16/10/2029'),
 '01245':('03607450012453','3607450CTLS0020QX','sthemO DDi QC 1&2','2','106371','IVDC8147124-187432','23/10/2024','22/10/2029')
}
cols=['MF_NAME','MF_SRN','REFERENCE','PRIMARY_DI','BASIC_UDI','TRADE_NAME','VERSION_NUMBER','UDI_DI_DATA_ULID']
identifiers={v[0] for v in expected.values()}
eu_rows=[]
with gzip.open(bulk,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True); header=next(r)
    assert len(header)==len(set(header))==60
    ix=[header.index(k) for k in cols]
    for n,row in enumerate(r,1):
        assert len(row)==60,n
        if row[ix[3]] in identifiers or (row[ix[1]]==manufacturer and row[ix[2]] in expected):
            eu_rows.append(dict(zip(cols,(row[i] for i in ix))))
assert n==8_156_374 and len(eu_rows)==2 and {x['REFERENCE'] for x in eu_rows}==set(expected)
eu_rows.sort(key=lambda x:x['REFERENCE'])
for row in eu_rows:
    assert row['MF_NAME']=='Diagnostica Stago' and row['MF_SRN']==manufacturer
    assert tuple(row[k] for k in ['PRIMARY_DI','BASIC_UDI','TRADE_NAME','VERSION_NUMBER'])==expected[row['REFERENCE']][:4]
malaysia=[]
rep='ALL EIGHTS (M) SDN BHD'
for ref,(di,basic,name,version,mid,reg,begin,end) in expected.items():
    captures=[]
    for tail in ['', '-repeat']:
        source=root/(ref+tail+'.html')
        raw=source.read_text()
        fields={key:plain(val) for key,val in re.findall(r'<tr><th>([^<]+)</th><td>(.*?)</td></tr>',raw,re.S)}
        assert fields['REGISTRATION NO']==reg and fields['ESTABLISHMENT NAME']==rep
        assert fields['ROLE OF ESTABLISHMENT']=='AUTHORIZED REPRESENTATIVE' and fields['VALIDITY DATE OF REGISTRATION']==begin+' - '+end
        assert 'Last updated on: Wednesday 9th of December 2026' in plain(raw)
        rows=[tuple(map(plain,re.findall(r'<td(?:\s+[^>]*)?>(.*?)</td>',chunk,re.S))) for chunk in re.findall(r'<tr data-key="\d+"[^>]*>(.*?)</tr>',raw,re.S)]
        assert len(rows)==3 and rows[0]==('1',name,ref),rows
        assert [x[2] for x in rows]==([ref,ref,ref] if ref=='01234' else [ref,'(not set)','(not set)']),rows
        assert not any(other in plain(raw) for other in [di,basic])
        captures.append(dict(pin(source),file=source.name))
    malaysia.append({'reference':ref,'matchedProductRow':1,'registerSiteDate':'2026-12-09','productName':name,'registration':reg,'representative':rep,'role':'AUTHORIZED REPRESENTATIVE',
                     'validFromAsFiled':begin,'validThroughAsFiled':end,'listedRows':len(rows),'additionalRowsWithSameReference':sum(x[2]==ref for x in rows[1:]),
                     'additionalRowsWithNoIdentifier':sum(x[2]=='(not set)' for x in rows[1:]),'url':'https://mdar.mda.gov.my/frontend/web?id='+mid+'&r=carian%2Fview','captures':captures})
print(json.dumps({
 'checkedOn':'2026-12-10',
 'euExtract':dict(eu,url='https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0',rowsScanned=n,sourceDate='2026-12-09'),
 'euDevices':eu_rows,'malaysianRegistrations':malaysia
},indent=2,ensure_ascii=False))
