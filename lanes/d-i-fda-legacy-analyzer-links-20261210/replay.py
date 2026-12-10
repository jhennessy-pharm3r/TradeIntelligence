"""Replay factual FDA decision and applicant fields; retain no contacts, scans, or product procedures."""
import csv,hashlib,html,io,json,pathlib,re,sys,zipfile
from datetime import datetime
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
get=lambda f:(root/f).read_bytes()
sha=lambda b:hashlib.sha256(b).hexdigest()
def doc(f):
 b=get(f);return {'bytes':len(b),'sha256':sha(b)}
phone_or_address_labels={'Applicant Contact','Correspondent','Correspondent Contact'}
keys=('510(k) Number','Device Name','Applicant','Classification Product Code','Date Received','Decision Date','Decision','Type')
cols=('KNUMBER','DEVICENAME','APPLICANT','PRODUCTCODE','DATERECEIVED','DECISIONDATE','DECISION','TYPE')
runs={'pmn96cur':('8cc8b09015a15938b691ed355b5945151b84cac20c2717928be76c66628a4c8f',101477),'pmnlstmn':('8612446eaa68630a92711c3e83365f3ee72d7ab03946cd04f1701379e217bfe1',329)}
file_base='https://www.accessdata.fda.gov/premarket/ftparea/'
decision_base='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='
pdf_base='https://www.accessdata.fda.gov/cdrh_docs/'
special='K263879'
picks={'K955040','K962674','K964718','K961579',special}
blobs={};archive={}
for name,(fingerprint,n) in runs.items():
 f=name+'.zip';b=get(f);assert sha(b)==fingerprint
 with zipfile.ZipFile(io.BytesIO(b)) as z:
  mem=name+'.txt'; assert z.testzip() is None and z.namelist()==[mem]; m=z.getinfo(mem)
  seen={};r=csv.DictReader(z.read(mem).decode('latin-1').splitlines(),delimiter='|')
  assert len(r.fieldnames)==22 and all(c in r.fieldnames for c in cols)
  for i,row in enumerate(r,1):
   assert len(row)==22 and None not in row
   k=row['KNUMBER']
   if k in picks:
    assert k not in seen
    seen[k]={'logicalRecord':i,'fields':{c:row[c] for c in cols}}
  assert i==n
 assert set(seen)==(picks if name=='pmn96cur' else {special})
 archive[name]=seen;blobs[name]=doc(f)|{'publisherUrl':file_base+f,'publishedLastModified':'2026-12-07T10:14:53Z','recordCount':n,'member':{'filename':mem,'bytes':m.file_size,'crc32':f'{m.CRC:08x}'}}
assert archive['pmn96cur'][special]['fields']==archive['pmnlstmn'][special]['fields']
rows={}
for k in sorted((picks-{special})|{'K942117'}):
 f=k+'.html';s=get(f).decode('utf-8')
 def clean(x):return ' '.join(html.unescape(re.sub(r'<[^>]+>',' ',x)).split())
 vals={clean(a):clean(b) for a,b in re.findall(r'<th\b[^>]*>(.*?)</th>\s*<td\b[^>]*>(.*?)</td>',s,re.I|re.S) if clean(a) in keys}
 assert set(vals)==set(keys) and vals['510(k) Number']==k
 assert vals['Applicant']=='American Bioproducts Co.'
 if k in archive['pmn96cur']:
  w=archive['pmn96cur'][k]
  expect={a:(w['fields'][b] if b!='DECISION' else 'Substantially Equivalent (SESE)') for a,b in zip(keys,cols,strict=True)}
  assert vals==expect
 else:w=None
 assert not set(vals)&phone_or_address_labels
 url=pdf_base+'pdf/'+k+'.pdf'
 index=bool(re.search('HREF="'+re.escape(url)+'"',s,re.I))
 if k in ('K962674','K964718','K961579'):assert index
 if k=='K955040':assert not index
 for d in ('Date Received','Decision Date'):
  vals[d]=datetime.strptime(vals[d],'%m/%d/%Y').date().isoformat()
 rows[k]={'decisionPage':doc(f)|{'publisherUrl':decision_base+k},'decision':vals,'latestArchiveLogicalRecord':None if w is None else w['logicalRecord'],'summaryIndexed':index}
for f in ['K962674','K964718','K051054']:
 assert get(f+'.pdf').startswith(b'%PDF-')
assert rows['K962674']['decision']['Device Name']=='STA - VWF CONTROL [N]+[P] KIT'
assert rows['K964718']['decision']['Device Name']=='STA D-DI CALIBRATOR KIT'
assert rows['K955040']['decision']['Device Name']=='AT-III CONTROL PLASMA KIT'
assert rows['K942117']['decision']['Device Name']=='STA AUTOMATED MULTI-PARAMETRIC ANALYZER'
assert rows['K961579']['decision']['Device Name']=='STA COMPACT AUTOMATED MULTI-PARAMETRIC ANALYZER'
receipt={'scope':'FDA dated decision and related-analyzer identity metadata only. No applicant contacts, current catalogue/holder inference, formulation, procedures, shipments or runtime admissions.',
 'archives':blobs,'k263879RecentArchiveCrossCheck':{'archiveRecord':archive['pmn96cur'][special]['logicalRecord'],'latestMonthRecord':archive['pmnlstmn'][special]['logicalRecord'],'sameExactDecisionFields':True,'countsAsAdditionalDecision':False},
 'manufacturerFormerNameWitness':doc('K051054.pdf')|{'publisherUrl':pdf_base+'pdf5/K051054.pdf','physicalPage':1,'interpretation':'One applicant filing identifies Diagnostica Stago under the former American Bioproducts name; this does not attribute all American Bioproducts products to the present group.'},
 'exactLegacyRelatedAnalyzerEvidence':[
  {'decision':'K962674','source':doc('K962674.pdf')|{'publisherUrl':pdf_base+'pdf/K962674.pdf','physicalPage':1},'namedAnalyzerApplications':['K942117'],'admissionScope':'dated historical FDA record and applicant-reported analyzer reference only'},
  {'decision':'K964718','source':doc('K964718.pdf')|{'publisherUrl':pdf_base+'pdf/K964718.pdf','physicalPage':4,'decisionLetterPhysicalPage':2},'namedAnalyzerApplications':['K942117','K961579'],'admissionScope':'dated historical FDA record and applicant-reported analyzer references only'}],
 'held':{'K955040':{'publishedFdaDecision':True,'exactStagoProductRelationship':'unverified','includeInStagoProductTotals':False,'summaryIndexed':False}},
 'decisionsAndAnalyzerReferences':rows}
print(json.dumps(receipt,indent=2,ensure_ascii=False))
