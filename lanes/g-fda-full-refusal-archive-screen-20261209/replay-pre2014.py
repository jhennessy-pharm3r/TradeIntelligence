import csv, io, json, re, sys, unicodedata
from collections import Counter
from datetime import date
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
root, scope, release = map(Path, sys.argv[1:4])
assert sha256(scope.read_bytes()).hexdigest()=='95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89'
assert sha256(release.read_bytes()).hexdigest()=='ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9'
co=json.loads(scope.read_text())['history']
selected={r['fei']:r['reportedName'] for r in co['exactFeis']}
candidate={r['fei'] for r in co['candidateFeis']}
assert (len(selected),len(candidate),set(selected)&candidate)==(10,30,set())
existing={c['id'] for c in json.loads(release.read_text())['claims'] if c.get('topic')=='trade'}
norm=lambda x:' '.join(re.findall(r'[a-z0-9]+',unicodedata.normalize('NFKD',x).casefold()))
aliases=re.compile(r'\b(?:stago|tcoag|biocytex|hemosonics|hemo sonics|dsrv|american bioproducts|gradipore|milenia)\b')
pins=[
 ('2002-2006','d628085b02dfcba9f20cd2b3eceac082fadcc6e857ff04ccdc7ad517255149d7',18981916),
 ('2007-2010','a65cca01b7806743e2a9f77cd80021fb88d55c892674b56454c290d3bbcefcab',14479564),
 ('2011-2013','baaeeeb60866a58d57d67a79cb381bf37468a61171af0e3daf6f8c2cc8a05e65',26279080),
]
months=('Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec')
required=['ENTRY_NUM','RFRNC_DOC_ID','LINE_NUM','LINE_SFX_ID','REFUSAL_DATE','MFG_FIRM_FEI_NUM','LGL_NAME','ISO_CNTRY_CODE']
h=[]; across=set()
for period,pin,expected in pins:
 first,last=map(int,period.split('-'))
 zpath=root/f'{period}.zip'; raw=zpath.read_bytes()
 assert raw==(root/f'{period}.repeat.zip').read_bytes() and sha256(raw).hexdigest()==pin
 member='REFUSAL_ENTRY_'+period.replace('-','_')+'.csv'
 with ZipFile(zpath) as z:
  assert sorted(z.namelist())==['ACT_SECTION_CHARGES.csv',member] and z.testzip() is None
  info=z.getinfo(member); payload=z.read(member)
  assert len(payload)==expected
 rd=csv.DictReader(io.TextIOWrapper(io.BytesIO(payload),encoding='utf-8-sig',newline=''),strict=True)
 assert rd.fieldnames and len(rd.fieldnames)==len(set(rd.fieldnames)) and set(required)<=set(rd.fieldnames)
 seen=set(); duplicates=0; unavailable=0; blank=0; years=Counter(); bins=Counter(); kept=[]; dates=set(); region=Counter(); casehits=[]
 for row_num,row in enumerate(rd,1):
  assert None not in row and all(value is not None for value in row.values())
  raw_date=re.fullmatch(r'(\d{1,2})-([A-Za-z]{3})-(\d{2})',row['REFUSAL_DATE'].strip())
  assert raw_date
  d,m,y=raw_date.groups()
  day=date(2000+int(y),months.index(m.title())+1,int(d)).isoformat()
  assert first<=int(day[:4])<=last
  key=tuple(row[k].strip() for k in required[:4])+(day,)
  assert all(key[:3])
  if key in seen: duplicates+=1
  seen.add(key)
  oid='fda-refusal-line-'+sha256('|'.join(key).encode()).hexdigest()[:20]
  if oid in existing:casehits.append(oid)
  cc=row['ISO_CNTRY_CODE'].strip(); fei=row['MFG_FIRM_FEI_NUM'].strip(); name=row['LGL_NAME'].strip()
  years[day[:4]]+=1; bins[day[:7]]+=1; dates.add(day)
  if cc in ('FR','IE','DE'):region[(cc,day[:7])]+=1
  if not re.fullmatch(r'[1-9][0-9]*',fei):unavailable+=1
  if not name:blank+=1
  reported=norm(name); mode=None
  if fei in selected:mode='selected-fei-and-normalized-label' if reported==norm(selected[fei]) else 'selected-fei-other-label'
  elif fei in candidate:mode='candidate-fei-held'
  elif aliases.search(reported):mode='name-only-held'
  if mode:
   kept.append({'key':oid,'date':day,'reportedManufacturerFei':fei,'reportedManufacturerName':name,'manufacturerCountryCodeAsFiled':cc,'kind':mode,'inCanonicalRelease':oid in existing,'recordOrdinal':row_num})
 assert len(seen)+duplicates==sum(years.values())==sum(bins.values())
 overlap=len(seen&across); across.update(seen)
 h.append({'period':period,'archiveUrl':'https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/'+f'Import_Refusal_{period}.zip','zipSha256':pin,
           'zipBytes':len(raw),'member':member,'memberBytes':len(payload),'memberSha256':sha256(payload).hexdigest(),'memberCrc32':f'{info.CRC:08x}',
           'packagedUnzoned':info.date_time,'sourceRows':sum(years.values()),'uniqueSourceLineKeys':len(seen),'duplicateKeys':duplicates,
           'sharedKeysWithEarlierArchivePeriods':overlap,'unusableManufacturerFeis':unavailable,'blankManufacturerNames':blank,
           'firstRefusalDate':min(dates),'lastRefusalDate':max(dates),'years':dict(years),'months':dict(bins),
           'manufacturerCountryLines':{cc:{m:v for (c,m),v in region.items() if c==cc} for cc in ('FR','IE','DE')},
           'admittedExistingCanonicalIdsReproduced':casehits,'cohortScreen':kept})
assert len(h)==3
result={'pins':h,'baselineSha256':sha256(scope.read_bytes()).hexdigest(),'selectedManufacturerFeis':10,'candidateManufacturerFeisHeld':30,'canonicalClaimsAdded':0,'scope':'FDA refusal lines and reported manufacturer fields, not shipment volumes, U.S. import totals, current authorization or group identity evidence.'}
(root/'pre2014-screen.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps([{k:v for k,v in a.items() if k not in ('months','manufacturerCountryLines')} for a in h],ensure_ascii=False,indent=2))
