"""Scoped Taiwan licence/UDI crosswalk with exact U.S. device identifiers."""
import collections,csv,hashlib,io,json,pathlib,re,sys,zipfile
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
receipt=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '../stago-udi-recall-crosswalk-20261210/receipt.json')
base=json.loads(receipt.read_text())
byref={
 '00675':('13607450006756','衛署醫器輸字第021232號'),
 '00678':('03607450006780','衛署醫器輸字第021232號'),
 '00600':('03607450006001','衛署醫器輸字第021933號')}
bydi={di:(ref,licence) for ref,(di,licence) in byref.items()}
negative={'03607450005943':'U.S. 00594 distinct product control','03607450006759':'U.S. Unicalibrator unit-of-use alias'}
licences={v[1] for v in byref.values()}
names={
 'register':('68_2.csv','https://data.fda.gov.tw/data/opendata/export/68/csv','https://data.gov.tw/dataset/9576'),
 'tudid':('197_2.csv','https://data.fda.gov.tw/data/opendata/export/197/csv','https://data.gov.tw/dataset/151955')}
def project(kind,basefield,keys,fields):
 m,url,dataset=names[kind];path=root/(kind+'.zip')
 with path.open('rb') as f: sha=hashlib.file_digest(f,'sha256').hexdigest()
 with zipfile.ZipFile(path) as z:
  assert z.namelist()==[m] and z.testzip() is None
  with z.open(m) as f: md=hashlib.file_digest(f,'sha256').hexdigest()
  with z.open(m) as f:
   reader=csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig',newline=''))
   assert set([basefield,*fields.values()])<=set(reader.fieldnames)
   rows=[];total=0
   for i,row in enumerate(reader,1):
    total=i
    if row[basefield].strip() in keys:
     rows.append({'logicalRecord':i,**{f:row[h] for f,h in fields.items()}})
 return {'officialDownloadUrl':url,'officialDataset':dataset,'governingLicence':'https://data.gov.tw/license','fileBytes':path.stat().st_size,'sha256':sha,'member':m,'memberSha256':md,'logicalDataRecords':total},rows
df=dict(basicDi='基本DI',model='型號',licence='許可證字號（類型）',issuingAgency='UDI發碼機構')
rf=dict(licence='許可證字號',product='英文品名',applicant='申請商名稱',manufacturer='製造商名稱',issued='發證日期',expiry='有效日期',cancellation='註銷狀態',manufacturerCountry='製造廠國別',qsd='製造許可登錄編號')
rp,rows=project('register','許可證字號',licences,rf);up,device=project('tudid','基本DI',set(bydi)|set(negative),df)
for r in rows:
 assert r['applicant']=='成信新貿易股份有限公司'
 assert r['manufacturer']=='DIAGNOSTICA STAGO S.A.S.' and r['manufacturerCountry']=='FR'
 assert r['licence'] in licences
assert len(rows)==4
assert all(len([r for r in rows if r['licence']==l])==2 for l in licences)
assert all({r['qsd'] for r in rows if r['licence']==l}=={'','QSD4951'} for l in licences)
positive=[]
for di,(ref,permit) in bydi.items():
 matches=[r for r in device if r['basicDi']==di];assert len(matches)==1
 d=matches[0];assert (d['model'],d['licence'])==(ref,permit)
 us=next(x for x in base['positive'] if x['catalogueAsPrinted']==d['model'])
 u=us['publicRegistry']
 assert any(i['id']==di and i['role']=='Primary' for i in u['identifiers']) and u['versionOrModel']==ref
 positive.append({'TaiwanDevice':d,'TaiwanLicenceSourceOrdinals':[r['logicalRecord'] for r in rows if r['licence']==permit],
  'usNlmPrimaryDi':di,'usNlmPage':'https://accessgudid.nlm.nih.gov/devices/'+di,'usNlmVersionOrModel':u['versionOrModel'],
  'usNlmCatalogueNumber':u['catalogueNumber'],'fdaProductRecordUs':us['fdaRecallRecord'],'fdaUsBasis':us['relationship']})
seen={di:[r for r in device if r['basicDi']==di] for di in negative}
old=pathlib.Path(sys.argv[3] if len(sys.argv)>3 else 'prior-tw-projection.json')
prior_data=json.loads(old.read_text())['registry']
cohort_fields=dict(licence='許可證字號',cancellation='註銷狀態',cancellationDate='註銷日期',
 expiryAsPrinted='有效日期',issuedAsPrinted='發證日期',changedAsPrinted='異動日期',product='英文品名',
 specification='醫器規格',applicant='申請商名稱',applicantBusinessId='申請商統一編號',manufacturer='製造商名稱',
 manufacturerAddressAsPrinted='製造廠廠址',manufacturerCountry='製造廠國別',qsd='製造許可登錄編號',reviewDocumentId='通關簽審文件編號')
candidates=set();fresh=[]
with zipfile.ZipFile(root/'register.zip') as z,z.open('68_2.csv') as f:
 for no,row in enumerate(csv.DictReader(io.TextIOWrapper(f,encoding='utf-8-sig',newline='')),1):
  if re.fullmatch(r'DIAGNOSTICA STAGO(?: S[.]A[.]S[.])?',row['製造商名稱'].strip(),re.I):
   fresh.append(dict(logicalRecord=no,**{k:row[v] for k,v in cohort_fields.items()}))
   candidates.add(row['許可證字號'])
def counter(items):return collections.Counter(tuple(v[k] for k in cohort_fields) for v in items)
old_set={r['licence'] for r in prior_data}
added,removed=counter(fresh)-counter(prior_data),counter(prior_data)-counter(fresh)
assert len(old_set)==60 and len(prior_data)==119
assert len(fresh)==121 and len(candidates)==61 and sum(added.values())==2 and not removed
new_key='衛部醫器輸字第039044號'
assert candidates-old_set=={new_key} and old_set<=candidates
new_rows=[x for x in fresh if x['licence']==new_key]
assert {x['reviewDocumentId'] for x in new_rows}=={'DHA05603904400'}
assert {x['qsd'] for x in new_rows}=={'','QSD4951 QSD4951 QSD4951 QSD4951'}
assert {x['issuedAsPrinted'] for x in new_rows}=={'2026/11/03'} and len(new_rows)==2
nf=dict(basicDi='基本DI',model='型號',licence='許可證字號（類型）')
_,new_devices=project('tudid','許可證字號（類型）',{new_key},nf)
assert not new_devices
retain=('logicalRecord','licence','product','applicant','manufacturer','manufacturerCountry','issuedAsPrinted','expiryAsPrinted','changedAsPrinted','cancellation','qsd','reviewDocumentId')
cohort={'priorNamedProjectionSha256':hashlib.sha256(old.read_bytes()).hexdigest(),'counts':{'priorSourceRows':119,'currentSourceRows':121,'priorLicenceKeys':60,'currentLicenceKeys':61,'addedExactKeys':1,'changedPriorRows':0},
 'newLicenceKey':new_key,'newSourceRows':[{k:r[k] for k in retain} for r in new_rows],'udiExactLicenceKeyRowsInThisSnapshot':0,
 'limits':'Two register rows are one licence. A repeated QSD token is one repeated identifier string, not four permits or sites. A blank cancellation field or no exact UDI join does not determine current authorisation or product availability.'}
print(json.dumps({'scope':'Exact catalogue-model and identifier correspondence between dated national registry entries only. No physical manufacturing site, shipment, history of inventory, Taiwan recall lot, current licence status or Taiwanese corrective action is inferred. The Taiwan Applicant field does not identify the customs importer of record.',
 'publishers':{'Taiwan':'Taiwan Food and Drug Administration, Government Open Data Platform, Government Open Data License v1.0','US':'AccessGUDID (NLM/FDA); no endorsement or D&B/GMDN data'},
 'sourceCaptures':{'TaiwanLicence':rp,'TaiwanUdi':up,'usReviewedReceiptSha256':hashlib.sha256(receipt.read_bytes()).hexdigest()},'taiwanNamedCohortDelta':cohort,'TaiwanLicenceRows':rows,'exactCrosswalk':positive,
 'boundedChecks':[{'id':di,'context':label,'countOfLiteralDIsInThisTaiwanExport':len(seen[di]),'note':'No claim of absence beyond this exact snapshot and identifier.'} for di,label in negative.items()],
 'totals':{'exactProductIdentifierMatches':len(positive),'distinctTaiwanLicenceKeys':len(licences),'distinctTaiwanLicenceSourceRows':len(rows),'canonicalAdmissions':0}},indent=2,ensure_ascii=False))
