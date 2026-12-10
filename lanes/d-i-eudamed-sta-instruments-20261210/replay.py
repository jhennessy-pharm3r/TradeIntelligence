"""Verify all exact EU group rows and U.S. outcomes against original public bytes."""
from collections import Counter
import csv,gzip,hashlib,json,sys
from pathlib import Path
p=Path(__file__)
r=json.loads(p.with_name('receipt.json').read_text())
q=json.loads((p.parents[2]/'src/eudamed-sta-instruments.runtime.json').read_text())
export,usdir=map(Path,sys.argv[1:])
assert export.stat().st_size==r['extract']['compressedBytes']
with export.open('rb') as f: assert hashlib.file_digest(f,'sha256').hexdigest()==r['extract']['sha256']
eu=[]
pins={row['eu']['PRIMARY_DI']:row for row in r['rows']}
assert len(pins)==len(r['rows'])==19
with gzip.open(export,'rt',encoding='utf-8',newline='') as f:
    reader=csv.reader(f,strict=True);header=next(reader);assert len(header)==len(set(header))==r['extract']['headerColumnCount']
    proj={k:header.index(k) for k in r['rows'][0]['eu']}
    i,j,k=(proj[v] for v in ('PRIMARY_DI','BASIC_UDI','MF_SRN'))
    length=0
    for row in reader:
        length+=1
        assert len(row)==len(header),length
        if row[i] in pins or row[j] in r['scope']['groups']:
            assert row[k]==r['scope']['srn']
            eu.append({k:row[v] for k,v in proj.items()})
assert length==r['extract']['rowsScanned']
assert sorted(eu,key=lambda t:t['REFERENCE'])==[row['eu'] for row in r['rows']]
assert Counter(row['BASIC_UDI'] for row in eu)=={'3607450INST0003UH':5,'3607450INST0004UK':14}
assert Counter(row['us']['status'] for row in r['rows'])=={200:6,404:13}
output=[]
for row in r['rows']:
    e,u=row['eu'],row['us']; di=e['PRIMARY_DI']
    f=usdir/(di+'.json'); data=f.read_bytes(); headers=f.with_suffix('.headers').read_text()
    status=int([x.split()[1] for x in headers.splitlines() if x.startswith('HTTP/')][-1])
    assert (len(data),hashlib.sha256(data).hexdigest(),status)==(u['bytes'],u['sha256'],u['status'])
    d=json.loads(data); brand=None
    if status==200:
        rec=d['gudid']['device']
        primary=[i for i in rec['identifiers']['identifier'] if i['deviceIdType']=='Primary']
        assert len(primary)==1 and (primary[0]['deviceId'],primary[0]['deviceIdIssuingAgency'])==(di,'GS1')
        assert rec['versionModelNumber']==e['REFERENCE'] and rec['companyName']=='DIAGNOSTICA STAGO'
        assert all(rec[k]==v for k,v in u.items() if k not in ('bytes','sha256','status'))
        brand=rec['brandName']
    else: assert status==404 and d=={'error':f'No device found for DI {di}'}
    output.append([di,e['BASIC_UDI'],e['REFERENCE'],e['TRADE_NAME'],e['UUID'],brand])
assert q=={'groups':r['scope']['groups'],'manufacturer':['Diagnostica Stago',r['scope']['srn']],'source':r['extract']['documentation'],'rows':output}
print(f'{length:,} source rows checked; 19 registrations in two exact basic-identifier groups; 6 exact U.S. matches and 13 dated no-record results.')
