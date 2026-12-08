import hashlib,json,re,sys,zipfile
from pathlib import Path
AUTH_NAME=b'DIAGNOSTICA STAGO UK LTD'
LANE=Path(__file__).resolve().parent
PIN=json.loads((LANE/'pins.json').read_text())
ORDER=['importers_h1_2025.zip','importers_h2_2025.zip','exporters_2025.zip','importers_h1_2026.zip','importers_h2_2026.zip','importers2609.zip','exporters_2026.zip','exporters2609.zip']
def read(path):
 pin=PIN[path.name]
 assert pin['repeatExact'] and path.stat().st_size==pin['bytes']
 with path.open('rb') as f:
  sha=hashlib.file_digest(f,'sha256').hexdigest()
 assert sha==pin['sha256'],path.name
 with zipfile.ZipFile(path) as z:
  assert len(z.infolist()) in range(1,14)
  assert all(re.fullmatch(r'(?:importers|exporters)(?:25|26)\d{2}\.txt',i.filename,re.I) for i in z.infolist()),[(i.filename,i.file_size) for i in z.infolist()]
  assert all(i.file_size<=40*1024*1024 and i.flag_bits&1==0 for i in z.infolist())
  assert z.testzip() is None
  month_files=[]
  for i in sorted(z.infolist(),key=lambda a:a.filename):
   m='20'+Path(i.filename).stem[-4:]
   role='import' if i.filename.lower().startswith('importers') else 'export'
   assert path.name.startswith(role+'ers'),(path,i.filename)
   results=[];seen=set();count=0;near=0;quarantined=[]
   with z.open(i) as f:
    for index,l in enumerate(f,1):
     row=l.rstrip(b'\r\n').split(b'\t')
     if len(row)<3 or row[0]!=m.encode():
      if i.filename=='importers2504.txt' and index==29481 and row[0]==b'' and row[2].strip().upper()!=AUTH_NAME and not any(c.strip() for c in row[9:]):
       quarantined.append(dict(row=index,reason='company row has neither month value nor codes; not the target'))
       continue
      raise ValueError((i.filename,index,'unexpected format or month',len(row)))
     count+=1
     name=row[2].strip().upper()
     if name!=AUTH_NAME:
      if b'STAGO' in name:near+=1
      continue
     assert len(row)==59
     codes=[c.decode('ascii') for c in row[9:] if c.strip()]
     assert all(re.fullmatch(r'\d{8}',a) for a in codes)
     assert len(codes)==len(set(codes))
     assert row[1].isdigit() and int(row[1])>=1
     assert re.fullmatch(rb'[A-Z0-9 ]{5,8}',row[8].strip().upper())
     assert not seen.intersection(codes)
     seen.update(codes)
     results.append(dict(row=index,companyName=row[2].decode('ascii'),companyPostcodeMatchesRegister=(row[8].strip().replace(b' ',b'')==b'RG74GB'),codes=codes))
   month_files.append(dict(fileName=i.filename,crc32=f'{i.CRC:08x}',uncompressedBytes=i.file_size,role=role,month=m,rowsScanned=count,nearNameRowsExcluded=near,quarantinedRows=quarantined,exactCompanyRows=results))
 return dict(url=pin['url'],zipBytes=path.stat().st_size,zipSha256=sha,months=month_files)

if __name__=='__main__':
 if len(sys.argv)!=2:raise SystemExit('Usage: python -B replay.py ORIGINAL_ZIPS_DIRECTORY')
 root=Path(sys.argv[1]).resolve()
 results=[read(root/n) for n in ORDER]
 assert results==json.loads((LANE/'receipt.json').read_text()),'normalized source rows disagree'
 by={}
 for a in results:
  for m in a['months']:
   key=m['role'],m['month']
   codes=sorted({c for r in m['exactCompanyRows'] for c in r['codes']})
   previous=by.get(key)
   assert previous is None or previous==codes,(key,previous,codes)
   by[key]=codes
 for k,v in sorted(by.items()):print(k,len(v),','.join(v))
 assert set(by)=={(d,str(y)+str(m).zfill(2)) for d in ('import','export') for y,last in ((2025,12),(2026,9)) for m in range(1,last+1)}
 print('totals',[(d,sum(len(x) for k,x in by.items() if k[0]==d),len(set(v for k,x in by.items() if k[0]==d for v in x))) for d in ['import','export']])
