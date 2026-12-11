#!/usr/bin/env python3
"""Scope a newer official FDA weekly snapshot and compare only exact retained grains."""
from collections import Counter,defaultdict
import argparse,csv,hashlib,io,itertools,json,re,zipfile
from pathlib import Path
FDA='https://www.accessdata.fda.gov/premarket/ftparea/'
BASE_INPUTS={
 'scope':('docs/audits/data-consolidation-baseline-2026-12-03.json','95400c1d6c168db1d784d3eaa57981179f8fc7a87aea41cd73d7f870c5c5ee89'),
 'listing':('src/stago-listing-directory.runtime.json','0e0deb26857099bcd4e7e497749d3aa6cc9ffc16becc352ef31295f811def811'),
 'parity':('lanes/d-fda-listing-parity/receipt.json','6b4793884c36f6f4f6aa6275dd51c06cc562d18831d1c46bf8da0c6548fa5ddc'),
 'roles':('lanes/c03-fda-weekly-directional-boundary/receipt.json','11f74f8469c04a87a666350ba8cb9ae11380657aa3454c890eedacb5d78102d3'),
 'identity':('lanes/c-fda-identity/registration-identity-receipt.json','4cfc1199efdb4e17220d8900397e969ce69adbf0396e25ce0708335af740ccfd'),
}
FIELDS={
 'Registration':('REG_KEY','REGISTRATION_NUMBER','FEI_NUMBER','ADDRESS_TYPE_ID','NAME','ISO_COUNTRY_CODE'),
 'registration_listing':('REGISTRATION_LISTING_ID','REG_KEY','KEY_VAL','PREMARKET_SUBMISSION_NUMBER'),
 'Listing_PCD':('key_val','PRODUCT_CODE'),
 'Listing_Proprietary_Name':('LISTING_PROP_NAME_ID','key_val','PROPRIETARY_NAME'),
 'listing_estabtypes':('REG_KEY','REGISTRATION_LISTING_ID','ESTABLISHMENT_TYPE_ID'),
 'Manu_ID_by_Imp':('REG_KEY','MANUFACTURER_REG_KEY','KEY_VAL'),
 'Reg_Imp_ID_by_Manu':('KEY_VAL','IMPORTER_REG_KEY','ESTABLISHMENT_REG_KEY'),
}
def require(value,msg):
 if not value: raise ValueError(msg)
def sha(b): return hashlib.sha256(b).hexdigest()
def num(x,suffix=False):
 m=re.fullmatch(r'([1-9][0-9]*)'+(r'(?:\.0)?' if suffix else ''),x)
 return m.group(1) if m else None
def snapshot(folder,t,callback,held_guard=None):
 paths=[folder/f'{t}.zip.{i}.bytes' for i in 'ab']
 b,c=(x.read_bytes() for x in paths)
 require(b and b==c,f'{t}: archives on repeat differed')
 url=FDA+t+'.zip'
 for i in 'ab':
  require((folder/f'{t}.zip.{i}.status').read_text().strip().split('\t')==['200',str(len(b)),url],f'{t}: missing exact access witness')
 with zipfile.ZipFile(io.BytesIO(b)) as z:
  require(z.namelist()==[t+'.txt'],f'{t}: ZIP member set changed')
  m=z.infolist()[0];raw=z.read(m)
 try: text,enc=raw.decode('utf-8-sig'),'utf-8-sig'
 except UnicodeDecodeError: text,enc=raw.decode('cp1252'),'cp1252'
 reader=csv.reader(io.StringIO(text,newline=''),delimiter='|')
 header=next(reader); cols=set(FIELDS[t]); locs=[header.index(k) for k in cols]
 require(len(header)==len(set(header)) and cols<=set(header),f'{t}: schema mismatch')
 counts=Counter(); held=[]
 for i,r in enumerate(reader,2):
  if not any(r):
   counts['blank']+=1;continue
  counts['nonblank']+=1
  if len(r)>len(header) and not any(r[len(header):]):
   counts['extraEmptyFields']+=1;r=r[:len(header)]
  elif len(r)<len(header) and max(locs)<len(r):
   counts['missingOptionalTrailingFields']+=1;r+=['']*(len(header)-len(r))
  if len(r)!=len(header):
   require(held_guard and held_guard(r),f'{t}: unexpected width at logical row {i}')
   held.append({'record':i,'actualFields':len(r),'expectedFields':len(header)})
   continue
  counts['screened']+=1
  callback({k:r[header.index(k)] for k in FIELDS[t]},i)
 require(counts['nonblank']==counts['screened']+len(held),'row accounting mismatch')
 return dict(url=url,bytes=len(b),sha256=sha(b),matchedOriginalCaptures=2,member=m.filename,memberSha256=sha(raw),memberBytes=len(raw),memberCRC32=f'{m.CRC:08x}',packagingDateUnzoned='-'.join([str(m.date_time[0]),f'{m.date_time[1]:02}',f'{m.date_time[2]:02}']),encoding=enc,rowCounts=dict(counts),held=held)
def replay(folder,repo):
 pinned={}
 pins=[]
 for label,(path,digest) in BASE_INPUTS.items():
  raw=(repo/path).read_bytes()
  actual=sha(raw)
  require(digest is None or actual==digest,f'{label}: comparator digest mismatch')
  pinned[label]=json.loads(raw)
  pins.append({'label':label,'path':path,'sha256':actual})
 h=pinned['scope']['history']
 chosen={r['fei'] for r in h['exactFeis']}
 candidate={r['fei'] for r in h['candidateFeis']}
 previous={r['fei'] for r in h['candidateFeis'] if r['coveredByOlderCurrentRegistryCheck']}
 require(len(chosen)==10 and len(candidate)==30 and len(previous)==22 and not chosen&candidate,'comparison cohort changed')
 selected=chosen|candidate
 old_scope={e['fei']:e['registration_key'] for e in pinned['identity']['projection']['rows'] if e['address_type_as_filed']=='F' and e['fei'] in chosen}
 require(len(old_scope)==7,'bad historic exact comparator')
 registrations=defaultdict(list)
 def register(r,i):
  if r['FEI_NUMBER'] in selected:
   require(num(r['REG_KEY']),f'invalid scoped key {i}')
   registrations[r['FEI_NUMBER']].append((r['REG_KEY'],r['ADDRESS_TYPE_ID'],r['ISO_COUNTRY_CODE'],i))
 def guard(row):
  # No repair of malformed row. Abort if exact cohort FEI or an already verified scoped key appears.
  tokens={v for col in row for v in re.findall(r'[0-9]+',col)}
  return not tokens&(selected|set(old_scope.values()))
 sources=[snapshot(folder,'Registration',register,guard)]
 scope={}
 address_counts={}
 for fei,rows in registrations.items():
  fs={key for key,role,_,_ in rows if role=='F'}
  if fei in chosen and fs:
   require(len(fs)==1,f'ambiguous exact filed scope at {fei}')
   k=next(iter(fs));require(k not in scope,'multiple FEIs on an aligned key');scope[k]=fei
  address_counts[fei]={'facilityAddressRows':sum(r[1]=='F' for r in rows),'otherAddressRows':sum(r[1]!='F' for r in rows)}
 listings={}
 by_file=defaultdict(list)
 def listing(r,i):
  if r['REG_KEY'] not in scope:return
  lid,f,app=r['REGISTRATION_LISTING_ID'],r['KEY_VAL'],r['PREMARKET_SUBMISSION_NUMBER']
  require(num(lid) and num(f) and lid not in listings and (not app or re.fullmatch(r'(?:K|DEN)\d{6}',app)),f'bad listing {i}')
  listings[lid]=r['REG_KEY'];by_file[f].append((scope[r['REG_KEY']],lid,app or None,i))
 sources.append(snapshot(folder,'registration_listing',listing))
 codes,names=defaultdict(list),defaultdict(list)
 k_seen=set(); n_seen=set();role_seen=set()
 def code(r,i):
  f,c=r['key_val'],r['PRODUCT_CODE']
  if f in by_file:
   require(re.fullmatch(r'[A-Z0-9]{3}',c) and (f,c) not in k_seen,f'bad code {i}')
   k_seen.add((f,c));codes[f].append((c,i))
 def name(r,i):
  f=num(r['key_val'],True); pid,n=r['LISTING_PROP_NAME_ID'],r['PROPRIETARY_NAME']
  if f in by_file:
   require(num(pid) and pid not in n_seen and n.strip() and n.isprintable(),f'bad proprietary name {i}')
   n_seen.add(pid);names[f].append((n,i))
 def role(r,i):
  k,lid,rid=tuple(r[f] for f in FIELDS['listing_estabtypes'])
  if lid in listings:
   require(listings[lid]==k and num(rid) and (k,lid,rid) not in role_seen,f'bad role {i}')
   role_seen.add((k,lid,rid))
 for table,callback in [('Listing_PCD',code),('Listing_Proprietary_Name',name),('listing_estabtypes',role)]:
  sources.append(snapshot(folder,table,callback))
 require(by_file.keys()==codes.keys()==names.keys(),'missing known file code/name relation')
 tup=defaultdict(list)
 for f,ls in by_file.items():
  for fei,lid,app,lr in ls:
   for (name,nr),(code,cr) in itertools.product(names[f],codes[f]):
    tup[(fei,name,code,app)].append((lid,lr,nr,cr,f))
 prev_tuples={(r['fei'],r['label'],r['code'],r['application'] or None) for r in pinned['listing']['rows']}
 exact=set(tup)&prev_tuples
 new=set(tup)-prev_tuples; missing=prev_tuples-set(tup)
 def item(k):
  return {'fei':k[0],'literalProprietaryName':k[1],'fdaProductCode':k[2],'applicationAsFiled':k[3],
          'sourceLocators':[list(o[1:4]) for o in sorted(set(tup.get(k,())))]}
 roledata={}
 retained_counts={}
 for tab,label,mf,im in [('Reg_Imp_ID_by_Manu','manufacturerReport','ESTABLISHMENT_REG_KEY','IMPORTER_REG_KEY'),('Manu_ID_by_Imp','importerReport','MANUFACTURER_REG_KEY','REG_KEY')]:
  groups=defaultdict(set); count=Counter()
  def reported(r,i):
   m,k,f=r[mf],r[im],r['KEY_VAL']; a,b=m in scope,k in scope
   partition='bothScopedKeys' if a and b else 'knownManufacturerKeyOnly' if a else 'knownImporterKeyOnly' if b else 'neitherScopedKey'
   count[partition]+=1
   if not (a and b):return
   pair=(scope[m],scope[k])
   require(num(f) and f not in groups[pair],f'repeated or invalid selected pair/FILE at {i}')
   groups[pair].add(f)
  sources.append(snapshot(folder,tab,reported))
  require(sum(count.values())==sources[-1]['rowCounts']['screened'],'directional file accounting')
  roledata[label]=groups;retained_counts[label]=dict(sorted(count.items()))
 require({s['packagingDateUnzoned'] for s in sources}=={'2026-12-07'},'FDA originals are not the same weekly snapshot')
 a,b=roledata['manufacturerReport'],roledata['importerReport']
 m=[]
 for key in sorted(a.keys()|b.keys()):
  x,y=a[key],b[key]
  m.append({'manufacturerFei':key[0],'importerFei':key[1],'manufacturerReportRows':len(x),'importerReportRows':len(y),
            'bothDirectionsAtPairFileGrain':len(x&y),'distinctPairFileIds':len(x|y)})
 old_matrix=[{k:v for k,v in p.items() if k!='status'} for p in pinned['roles']['pairMatrix'] if p['distinctPairFileIds']]
 nres=[(k,tuple(v)) for k,v in tup.items() if k[3]=='K263879']
 require(len(nres)==2 and all(k[0]=='2245451' and k[2]=='GIR' and len(v)==1 for k,v in nres),'unexpected exact K263879 listing set')
 core={(o[0],o[1],o[4]) for _,v in nres for o in v}
 require(len(core)==1,'two label rows must use one literal listing and file key')
 lid,lr,f=next(iter(core))
 roles=sorted({rid for _,l,rid in role_seen if l==lid})
 k263={'establishmentFei':'2245451','filedRegistrationKey':listings[lid],
       'registrationListingId':lid,'fileId':f,'registrationListingLogicalRecord':lr,
       'premarketNumberAsFiled':'K263879','productCodeAsFiled':'GIR','establishmentTypeIdsAsFiled':roles,
       'proprietaryNames':[item(k) for k,_ in sorted(nres,key=lambda x:x[0][1])],
       'granularity':'Two proprietary-name records on one exact listing. No variant-specific DIs, catalogue REFs, manufacturing inputs, or new shipments inferred.'}

 return {'sourceInputs':pins,'newSnapshotSources':sources,'registrationComparison':{
    'selectedFeis':len(chosen),'candidateFeis':len(candidate),'formerCandidateStratum':len(previous),
    'formerlyOmittedCandidateStratum':len(candidate-previous),'selectedMatchedFacilityFeis':len(scope),
    'candidateExactMatches':[{'fei':f,**address_counts[f]} for f in sorted(candidate&registrations.keys())],
    'sameExactFiledFeiToKeySetAsPinnedNovember30':{v:k for k,v in scope.items()}==old_scope,
    'selectedReportedAddressRows':{f:address_counts[f] for f in sorted(chosen&registrations.keys())}},
  'listingComparison':{'distinctListingIds':len(listings),'distinctFileIds':len(by_file),'sourceCodeRelations':len(k_seen),
    'sourceProprietaryNameRows':len(n_seen),'sourceRoleRelations':len(role_seen),'rawTupleOccurrences':sum(map(len,tup.values())),
    'distinctLiteralTuples':len(tup),'exactTuplesAlsoInPublicIndex':len(exact),
    'literalSourceOnlyTuplesHeld':[item(k) for k in sorted(new,key=str)],
    'publicIndexOnlyTuplesHeld':[item(k) for k in sorted(missing,key=str)]},
  'exactK263879Listing':k263,
  'directionalReportingComparison':{'matrixOrderedPairs':len(scope)**2,'positivePairs':m,
    'samePositivePairCountsAsPrior':sorted(m,key=str)==sorted(old_matrix,key=str),'sourceRowPartitions':retained_counts},
  'scope':'FDA registration/listing and registered reporting directions only, not new portfolio admission, current authorization, a company identity determination, shipment data, delivery, importer of record, or regulatory applicability. No raw company/address/contact data.'}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('captures',type=Path);p.add_argument('repository',type=Path);p.add_argument('--expect',type=Path);a=p.parse_args()
 output=json.dumps(replay(a.captures,a.repository),indent=2,ensure_ascii=False)+'\n'
 if a.expect and a.expect.read_text()!=output:raise SystemExit('weekly receipt does not reproduce')
 if not a.expect:print(output,end='')
