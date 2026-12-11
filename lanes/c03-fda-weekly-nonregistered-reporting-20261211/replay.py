#!/usr/bin/env python3
"""Report aggregate-only exact scope for one FDA reporting table; no raw contact values."""
import argparse,csv,hashlib,io,json,re,zipfile
from collections import Counter
from pathlib import Path

SOURCE='https://www.accessdata.fda.gov/premarket/ftparea/Non_Reg_Imp_ID_by_Manu.zip'
SHA='c3b61a65cb5cf999aaa9ad3f2c852a17ad8cdbf63bd3873d1cd6c36a0feca9ae'
REG_SHA='12559f7fac74c346d1df4c4890cb181d0fe78e152868f2bfdd2a807aaea52cd9'
FEIS=set('2245451 3001573851 3003565434 3003943960 3004737529 3008386529 3014240198'.split())
def require(v,msg):
 if not v:raise ValueError(msg)
def sha(v):return hashlib.sha256(v).hexdigest()
def num(x):return bool(re.fullmatch(r'[1-9][0-9]*',x))
def read_member(raw,member):
 with zipfile.ZipFile(io.BytesIO(raw)) as z:
  require(z.namelist()==[member],'changed source member inventory')
  i=z.getinfo(member);b=z.read(i)
 try:t,enc=b.decode('utf-8-sig'),'utf-8-sig'
 except UnicodeDecodeError:t,enc=b.decode('cp1252'),'cp1252'
 require(i.date_time[:3]==(2026,12,7),'changed weekly packaging date')
 return t,{'member':member,'memberBytes':len(b),'memberSha256':sha(b),'crc32':f'{i.CRC:08x}','encoding':enc,'packagingDateUnzoned':'2026-12-07'}
def scope(raw):
 require(sha(raw)==REG_SHA,'exact comparator Registration archive required')
 t,meta=read_member(raw,'Registration.txt')
 records=csv.reader(io.StringIO(t,newline=''),delimiter='|')
 h=next(records);require(len(h)==len(set(h))==15,'changed Registration columns')
 key,fei,kind=(h.index(x) for x in ('REG_KEY','FEI_NUMBER','ADDRESS_TYPE_ID'))
 found={}
 for r in records:
  if len(r)>len(h) and not any(r[len(h):]):r=r[:len(h)]
  if len(r)==len(h) and r[kind]=='F' and r[fei] in FEIS:
   require(num(r[key]) and r[key] not in found,'ambiguous scoped registration key')
   found[r[key]]=r[fei]
 require(len(found)==7 and set(found.values())==FEIS,'missing exact facility-address scope')
 return found,meta
def screen(text,keys):
 lines=iter(text.splitlines());head=next(lines).split('|')
 fields=('ESTABLISHMENT_REG_KEY','KEY_VAL','IMPORTER_ADDRESS_ID')
 require(len(head)==len(set(head))==22 and tuple(head[:3])==fields,'expected source column layout')
 counts=Counter()
 record_keys=Counter()
 for row in lines:
  if not row.strip():continue
  cells=row.split('|');counts['nonblankPhysicalRecords']+=1
  if len(cells)>len(head) and not any(cells[len(head):]):
   cells=cells[:len(head)];counts['extraEmptyFieldsAligned']+=1
  if len(cells)!=len(head):
   counts['widthHeld']+=1
   if keys&set(re.findall(r'[0-9]+',row)):counts['heldScopedNumericTokenHits']+=1
   continue
  counts['alignedRecords']+=1
  if not num(cells[0]):
   counts['invalidLeadingKey']+=1
   if keys&set(re.findall(r'[0-9]+',row)):counts['invalidLeadingScopedNumericTokenHits']+=1
  if cells[0] in keys:
   record_keys[cells[0]]+=1
   counts['scopedExactRows']+=1
 require(counts['alignedRecords']+counts['widthHeld']==counts['nonblankPhysicalRecords'],'source accounting mismatch')
 return {x:counts[x] for x in ('nonblankPhysicalRecords','alignedRecords','extraEmptyFieldsAligned','widthHeld','heldScopedNumericTokenHits','invalidLeadingKey','invalidLeadingScopedNumericTokenHits','scopedExactRows')},record_keys
def replay(folder,comparator):
 raw=(folder/'a.zip').read_bytes()
 require(raw==(folder/'b.zip').read_bytes() and sha(raw)==SHA,'edited, incomplete or mismatched originals')
 for k in 'ab':
  require((folder/f'{k}.status').read_text().strip().split('\t')==['200',str(len(raw)),SOURCE],'unverified HTTP response')
 keys,meta=scope(comparator.read_bytes())
 text,sub=read_member(raw,'Non_Reg_Imp_ID_by_Manu.txt')
 stats,hits=screen(text,set(keys))
 require(stats['heldScopedNumericTokenHits']==stats['invalidLeadingScopedNumericTokenHits']==0,'a held line might intersect the exact registration keys')
 result={'officialDownload':{'url':SOURCE,'sha256':SHA,'bytes':len(raw),'sameOriginalCaptures':2,**sub},
         'registrationComparator':{'sha256':REG_SHA,**meta},'screen':stats,
         'scope':['Aligned printed registration keys for seven previously exact facility-address FEIs only. The other three historical manufacturer FEIs have no exact current weekly registration key; they were not assigned a reporting count.',
                  'Literal pipe columns, source announced as pipe-delimited. Physical records with a different width are held, never repaired. No archived contact, address, DUNS, company name, FILE key or unregistered entity identity is emitted. This supplements but does not combine with registered reporting or Shipment Details. Not a statement of shipping, active suppliers or current regulatory applicability.'],
         'exactScope':[{'fei':keys[key],'alignedReportingRows':hits[key]} for key in sorted(keys,key=keys.get)]}
 return result
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('capture',type=Path);p.add_argument('registration',type=Path);p.add_argument('--expect',type=Path);a=p.parse_args()
 s=json.dumps(replay(a.capture,a.registration),indent=2)+'\n'
 if a.expect and a.expect.read_text()!=s:raise SystemExit('FDA reporting receipt does not reproduce')
 if not a.expect:print(s,end='')
