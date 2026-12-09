import csv, hashlib, io, json, re, sys, unicodedata
from collections import Counter
from datetime import date
from pathlib import Path
from zipfile import ZipFile
root, scope=Path(sys.argv[1]),Path(sys.argv[2])
z=root/'original.zip'
original=z.read_bytes()
assert original==(root/'repeat.zip').read_bytes()
assert len(original)==7017787
assert hashlib.sha256(original).hexdigest()=='bd40860cb7a5b13fb4ca7c21519adb16347f55866a69a81be76a9bd22ad98685'
digest=lambda data:hashlib.sha256(data).hexdigest()
assert digest(scope.read_bytes())=='95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89'
h=json.loads(scope.read_text())['history']
exact={x['fei']:x['reportedName'] for x in h['exactFeis']}
held={x['fei'] for x in h['candidateFeis']}
assert len(exact)==10 and len(held)==30 and not set(exact)&set(held)
controls='fda-refusal-line-ca5a98fe036e92e7ea23'
months=('jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec')
keys=('ENTRY_NUM','RFRNC_DOC_ID','LINE_NUM','LINE_SFX_ID')
required=set(keys)|{'LGL_NAME','MFG_FIRM_FEI_NUM','REFUSAL_DATE'}
def normalized(s):
 return ' '.join(re.findall(r'[a-z0-9]+',unicodedata.normalize('NFKD',s).casefold()))
aliases=re.compile(r'(?<![a-z0-9])(?:stago|tcoag|biocytex|hemosonics|hemo sonics|dsrv|american bioproducts|gradipore|milenia)(?![a-z0-9])')
with ZipFile(z) as f:
 assert f.testzip() is None
 member='REFUSAL_ENTRY_2024-Nov2026.csv'
 assert sorted(f.namelist())==['ACT_SECTION_CHARGES.csv',member]
 info=f.getinfo(member)
 body=f.read(member)
 assert len(body)==22518050 and digest(body)=='5edd25a7c6a9dcd1d603ff8d0ef7ef18e16f7510913fa8f6fb1f748d401f967b'
rows=csv.DictReader(io.TextIOWrapper(io.BytesIO(body),encoding='utf-8-sig',newline=''),strict=True)
assert rows.fieldnames and required <= set(rows.fieldnames) and len(rows.fieldnames)==len(set(rows.fieldnames))
seen=set(); by_year=Counter(); by_month=Counter(); selected=Counter(); candidates=Counter(); lexical=Counter(); result=[]; unusable=0; empty_names=0; first=None; latest=None
for i,r in enumerate(rows,1):
 assert None not in r and all(value is not None for value in r.values())
 md=re.fullmatch(r'(\d{1,2})-([A-Za-z]{3})-(24|25|26)',r['REFUSAL_DATE'].strip())
 assert md
 dd,mm,yy=md.groups()
 day=date(2000+int(yy),months.index(mm.lower())+1,int(dd)).isoformat()
 first=day if first is None or day<first else first
 latest=day if latest is None or day>latest else latest
 by_year[day[:4]]+=1; by_month[day[:7]]+=1
 key=tuple(r[k].strip() for k in keys)+(day,)
 assert all(key[:3]) and key not in seen
 seen.add(key)
 fei,name=r['MFG_FIRM_FEI_NUM'].strip(),r['LGL_NAME'].strip()
 if not re.fullmatch(r'[1-9][0-9]*',fei): unusable+=1
 if not name: empty_names+=1
 word=normalized(name)
 kind=None
 if fei in exact:
  kind='selected-fei-and-normalized-label' if word==normalized(exact[fei]) else 'selected-fei-other-label'
  selected[(fei,kind)]+=1
 elif fei in held:
  kind='candidate-fei-held'
  candidates[fei]+=1
 elif aliases.search(word):
  kind='name-only-held'
  lexical[name]+=1
 if kind:
  oid='fda-refusal-line-'+digest('|'.join(key).encode())[:20]
  result.append({'key':oid,'date':day,'reportedManufacturerFei':fei,'reportedManufacturerName':name,'matchKind':kind,'recordOrdinal':i,'positiveControl':oid==controls})
n=len(seen); assert n==sum(by_year.values())==sum(by_month.values())
assert sum(selected.values())+sum(candidates.values())+sum(lexical.values())==len(result)
packet={
 'archive':{'url':'https://www.accessdata.fda.gov/scripts/ImportRefusals/downloads/Import_Refusal_2024-present.zip','zipSha256':digest(z.read_bytes()),'zipBytes':z.stat().st_size,'member':member,'memberBytes':len(body),'memberSha256':digest(body),'memberCrc32':f'{info.CRC:08x}','packagingTimeUnzoned':info.date_time},
 'cohort':{'baselineSha256':digest(scope.read_bytes()),'selectedFeiCount':len(exact),'unverifiedCandidateFeiCount':len(held),'nameTermsAreScreeningLeads':True,'role':'reported manufacturer only'},
 'rows':n,'unusableFeis':unusable,'emptyManufacturerNames':empty_names,'recordedFirstDate':first,'recordedLastDate':latest,'years':dict(by_year),'months':dict(by_month),
 'matched':result,
 'boundary':'Refusal lines only, not U.S. entries or sales, importer-of-record, shipments, corporate identity, complete month, or absence outside this particular archive.'
}
(root/'screen.json').write_text(json.dumps(packet,ensure_ascii=False,indent=2))
print(json.dumps(packet,ensure_ascii=False,indent=2))
