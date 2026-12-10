"""Cross-check the narrow HemoSonics comparison directly against official bytes."""
from collections import Counter
import csv,gzip,hashlib,json,sys
from pathlib import Path

export,us_dir=map(Path,sys.argv[1:])
p=json.loads(Path(__file__).with_name('receipt.json').read_text())
assert export.stat().st_size==p['extract']['compressedBytes']
with export.open('rb') as f:
    assert hashlib.file_digest(f,'sha256').hexdigest()==p['extract']['sha256']
scope=p['scope']
us={row['di']:row for row in p['us']}
assert len(us)==len(p['us'])==7
controls={'00850003761039':'HS-002','00850003761107':'KT-0039'}
eu={row['PRIMARY_DI']:row for row in p['eu']}
assert len(eu)==len(p['eu'])==scope['coveredRows']==5
assert set(us)==set(eu)|set(controls)
for di,expected in us.items():
    payload=(us_dir/f'{di}.json').read_bytes()
    assert (len(payload),hashlib.sha256(payload).hexdigest())==(expected['bytes'],expected['sha256'])
    status_lines=[line.split()[1] for line in (us_dir/f'{di}.headers').read_text().splitlines() if line.startswith('HTTP/')]
    assert int(status_lines[-1])==expected['status']
    obj=json.loads(payload)
    if expected['status']==404:
        assert di in eu and obj=={'error':f'No device found for DI {di}'}
    else:
        assert expected['status']==200
        rec=obj['gudid']['device']
        identifiers=[x for x in rec['identifiers']['identifier'] if x['deviceIdType']=='Primary']
        assert len(identifiers)==1 and identifiers[0]['deviceId']==di and identifiers[0]['deviceIdIssuingAgency']=='GS1'
        assert rec['companyName']=='HEMOSONICS, LLC'
        assert all(rec[k]==v for k,v in expected.items() if k not in ('di','status','bytes','sha256'))
        assert rec['versionModelNumber']==(controls[di] if di in controls else eu[di]['REFERENCE'])
assert Counter(us[d]['status'] for d in eu)=={200:1,404:4}
count=0
out=[]
control_matches=[]
with gzip.open(export,'rt',encoding='utf-8',newline='') as inp:
    rd=csv.reader(inp,strict=True);header=next(rd)
    assert len(header)==len(set(header))==p['extract']['headerColumnCount']
    ix={k:header.index(k) for k in next(iter(eu.values()))}
    s,b,d=(ix[k] for k in ('MF_SRN','BASIC_UDI','PRIMARY_DI'))
    for r in rd:
        count+=1
        assert len(r)==len(header),count
        if r[s]==scope['manufacturerSrn'] or r[b]==scope['basicDi'] or r[d] in eu:
            out.append({k:r[i] for k,i in ix.items()})
        if r[d] in controls: control_matches.append(r[d])
assert count==p['extract']['rowsScanned']
assert not control_matches
assert sorted(out,key=lambda r:r['REFERENCE'])==p['eu']
print(f'{count:,} EUDAMED rows; five HemoSonics identifiers, one exact U.S. overlap, four exact U.S. lookups returned 404, two distinct U.S. comparators.')
