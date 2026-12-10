"""Reconcile two exact EU STart Max rows and bounded public reference witnesses."""
import csv,gzip,hashlib,json,re,subprocess,sys
from html import unescape
from pathlib import Path
bulk,root,catalog=map(Path,sys.argv[1:4])
def pin(path):
    with path.open('rb') as f:return {'bytes':path.stat().st_size,'sha256':hashlib.file_digest(f,'sha256').hexdigest()}
assert pin(bulk)=={'bytes':1590955384,'sha256':'b303edfdb542eacb197c8652a88601c2e2fab2c442c78580462dd5cf54d6a92b'}
expected={'03607450590418':'59041','03607450590173':'59017'}
cols=['MF_NAME','MF_SRN','TRADE_NAME','REFERENCE','DEVICE_NAME','PRIMARY_DI','BASIC_UDI','UDI_DI_DATA_ULID','VERSION_NUMBER']
rows=[]
with gzip.open(bulk,'rt',encoding='utf-8',newline='') as f:
    r=csv.reader(f,strict=True); h=next(r); assert len(h)==len(set(h))==60
    ix=[h.index(k) for k in cols]
    for n,row in enumerate(r,1):
        assert len(row)==60,n
        if row[ix[5]] in expected or (row[ix[1]]=='FR-MF-000017089' and row[ix[6]]=='3607450INST0006UP'):
            rows.append({k:row[i] for k,i in zip(cols,ix)})
assert n==8156374 and len(rows)==2
assert {r['PRIMARY_DI']:r['REFERENCE'] for r in rows}==expected
assert all((r['MF_NAME'],r['MF_SRN'],r['TRADE_NAME'],r['BASIC_UDI'],r['VERSION_NUMBER'])==('Diagnostica Stago','FR-MF-000017089','STart Max','3607450INST0006UP','1') for r in rows)
assert len({r['UDI_DI_DATA_ULID'] for r in rows})==2
my=root/'malaysia.html'; s=my.read_text()
def words(value):return ' '.join(unescape(re.sub(r'<[^>]+>',' ',value)).split())
items=[tuple(map(words,re.findall(r'<td(?:\s+[^>]*)?>(.*?)</td>',raw,re.S))) for raw in re.findall(r'<tr data-key="\d+".*?>(.*?)</tr>',s,re.S)]
assert len(items)==17 and items[0]==('1','STart Max','59041') and all('59017' not in x for x in items)
plain=words(s)
assert all(x in plain for x in ('IVDA2254125-212967','ALL EIGHTS (M) SDN BHD','AUTHORIZED REPRESENTATIVE','02/10/2025','01/10/2030'))
a=subprocess.check_output(['pdftotext','-layout','-f','16','-l','16',catalog,'-'],stderr=subprocess.DEVNULL).decode()
assert re.search(r'59017[^\n]*STart Max',a,re.I) and '59041' not in a
us=[]
for di in expected:
    path=root/(di+'.json')
    status=re.findall(r'^HTTP/\S+ (\d+)',(root/(di+'.headers')).read_text(),re.M)[-1]
    assert status=='404' and json.loads(path.read_text())=={'error':'No device found for DI '+di}
    us.append(dict(pin(path),di=di,httpStatus=int(status),url='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di))
print(json.dumps({
 'checkedOn':'2026-12-10',
 'euExtract':dict(pin(bulk),url='https://api.datalake.sante.service.ec.europa.eu/eudamed-udi-full?format=csv&api-version=v1.0',rowsScanned=n,sourceDate='2026-12-09'),
 'euRows':rows,
 'malaysia':dict(pin(my),url='https://mdar.mda.gov.my/frontend/web?id=120243&r=carian%2Fview',registration='IVDA2254125-212967',systemEntries=len(items),matchedAnalyzerRow=1,matchedAnalyzerRef='59041',representative='ALL EIGHTS (M) SDN BHD',fromAsFiled='02/10/2025',throughAsFiled='01/10/2030'),
 'stagoCatalogue':dict(pin(catalog),url='https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=16',matchedRef='59017',pdfPage=16),
 'accessGudidExactSearches':us,
},indent=2,ensure_ascii=False))
