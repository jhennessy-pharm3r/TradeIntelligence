import concurrent.futures as cf,hashlib,json,re,sys,zipfile
from collections import defaultdict
from pathlib import Path
NAME=b'DIAGNOSTICA STAGO UK LTD'
if len(sys.argv)!=2:raise SystemExit('Usage: python -B replay.py ORIGINAL_ZIP_DIRECTORY')
ROOT=Path(sys.argv[1]).resolve()
LANE=Path(__file__).resolve().parent
PIN=json.loads((LANE/'pins.json').read_text())
assert all(pin['status']=='paired' for pin in PIN.values()) and len(PIN)==21
MAX=40<<20

def zip_manifest(p,pin):
 expected=range(1,7) if pin['half']=='h1' else range(7,13) if pin['half']=='h2' else range(1,13)
 want={f"{pin['role']}ers{str(pin['year'])[2:]}{x:02}.txt" for x in expected}
 stats=[]
 with zipfile.ZipFile(p) as z:
  entries=z.infolist()
  normalized={e.filename.lower().replace('..txt','.txt') for e in entries}
  if len(entries)!=len(want) or normalized!=want:raise ValueError(f'archive filename/expected month set mismatch; got {len(entries)} members')
  if not all(e.file_size<=MAX and not e.flag_bits&1 for e in entries):raise ValueError('unsupported archive member')
  if z.testzip() is not None:raise ValueError('archive CRC failure')
  for ent in sorted(entries,key=lambda a:a.filename.lower()):
   month=str(pin['year'])+ent.filename.lower().replace('..txt','.txt')[-6:-4]
   assert re.fullmatch(r'20[0-9]{2}(?:0[1-9]|1[012])',month)
   exact=[];near=0;scanned=0;quarantined=[];malformed=[];partial=[]
   with z.open(ent) as h:
    for n,line in enumerate(h,1):
     fields=line.rstrip(b'\r\n').split(b'\t')
     if len(fields)<3:
      malformed.append((n,'short row'));continue
     name=fields[2].strip().upper()
     if fields[0]!=month.encode():
      if fields[0]==b'' and name!=NAME and not any(f.strip() for f in fields[9:]):
       quarantined.append(dict(row=n,reason='no month or codes, different company'));continue
      known_non_target={
       ('importers1710.txt',28002):b'01710',
       ('exporters1811..txt',5053):b'2201811',
      }
      if known_non_target.get((ent.filename.lower(),n))==fields[0] and b'STAGO' not in name:
       quarantined.append(dict(row=n,reason='invalid month value, nontarget name'));continue
      malformed.append((n,'unexpected month'));continue
     scanned+=1
     if name!=NAME:
      if b'STAGO' in name:near+=1
      continue
     if len(fields)!=59 or not fields[1].isdigit() or int(fields[1])<1:
      malformed.append((n,'invalid selected company fields'));continue
     codes=[x.strip().decode('ascii') for x in fields[9:] if x.strip()]
     if len(codes)!=len(set(codes)):
      malformed.append((n,'duplicate selected commodity fields'));continue
     unsupported=[code for code in codes if not re.fullmatch(r'\d{8}',code)]
     if unsupported:
      if (ent.filename.lower(),n,unsupported)!=('importers1712.txt',5436,['30']):
       malformed.append((n,'invalid selected commodity field'));continue
      partial.append(dict(row=n,unsupportedPublishedTokens=unsupported,reason='source has a two-character token, meaning not verified'))
      codes=[code for code in codes if code not in unsupported]
     exact.append(dict(row=n,filedName=fields[2].strip().decode('ascii'),
       matchesCurrentRegisteredPostcode=fields[8].replace(b' ',b'').upper()==b'RG74GB',codes=codes))
   status='parser-held' if malformed else 'partial-code-width' if partial else 'parsed'
   stats.append(dict(originalMember=ent.filename,month=month,role=pin['role'],status=status,crc32=f'{ent.CRC:08x}',
     bytes=ent.file_size,validSourceRows=scanned,nearNameRowsExcluded=near,quarantinedRows=quarantined,malformedRows=malformed[:10],
     malformedTotal=len(malformed),partialCodeRows=partial,exactCompanyRows=exact if status in ('parsed','partial-code-width') else []))
 return stats

def read(item):
 name,pin=item;path=ROOT/name
 if pin['status']!='paired':return name,{**pin,'members':[]}
 with path.open('rb') as f:
  sha=hashlib.file_digest(f,'sha256').hexdigest()
 assert sha==pin['sha256'] and path.stat().st_size==pin['bytes'],name
 try:
  stats=zip_manifest(path,pin)
  print(name,len(stats),sum(len(x['exactCompanyRows']) for x in stats),sum(x['status']=='parser-held' for x in stats),flush=True)
  return name,{**pin,'members':stats}
 except (ValueError,AssertionError,zipfile.BadZipFile) as e:
  print(name,str(e),flush=True)
  return name,{**pin,'status':'parser-held','members':[],'error':str(e)}

with cf.ThreadPoolExecutor(max_workers=3) as pool:
 results=dict(pool.map(read,PIN.items()))
expected={}
for year in range(2016,2025):expected.update(json.loads((LANE/f'receipt-{year}.json').read_text()))
assert results==expected,'paired original archive replay differs'
rolemonths=defaultdict(dict)
for f in results.values():
 for m in f['members']:
  if m['status'] not in ('parsed','partial-code-width'):continue
  k=m['role'],m['month']
  assert k not in rolemonths
  rolemonths[k]={c for row in m['exactCompanyRows'] if row['matchesCurrentRegisteredPostcode'] for c in row['codes']}
assert len(rolemonths)==216
print('verified direction-months',len(rolemonths),'same name but postcode not matching',sum(not a['matchesCurrentRegisteredPostcode'] for f in results.values() for m in f['members'] for a in m['exactCompanyRows']))
for d in ('import','export'):
 fields=[codes for (role,_),codes in rolemonths.items() if role==d]
 print(d,len(fields),sum(bool(c) for c in fields),sum(len(c) for c in fields),len(set.union(set(),*fields)))
