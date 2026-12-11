#!/usr/bin/env python3
"""Reconcile exact FDA decisions and older registry/catalogue models, not new DI joins."""
import argparse,hashlib,json,re,subprocess
from pathlib import Path

SOURCES={
 'FDA-K263879-review.pdf':'https://www.accessdata.fda.gov/cdrh_docs/reviews/K263879.pdf',
 'FDA-K061805.pdf':'https://www.accessdata.fda.gov/cdrh_docs/pdf6/K061805.pdf',
 'Stago-2025-NA.pdf':'https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf',
}
GUDID={
  '13607450003335':('00333','03607450003338','Screen 5'),
  '13607450003342':('00334','03607450003345','Confirm'),
  '13607450003397':('00339','03607450003390','Screen 2'),
}
def assert_(x,msg):
 if not x:raise ValueError(msg)
def body(d,f,url):
 a,b=(d/f'{f}.{x}.bytes' for x in 'ab')
 raw=a.read_bytes()
 assert_(raw and raw==b.read_bytes(),f'{f}: originals differ')
 for x in 'ab':
  row=(d/f'{f}.{x}.status').read_text().strip().split('\t')
  assert_(len(row)==3 and row[0]=='200' and row[1]==str(len(raw)) and row[2]==url,f'{f}: source receipt mismatch')
 return a,raw,{'url':url,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'sameOriginalBodies':2}
def pdftext(path,page):
 return subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),'-layout',str(path),'-']).decode()
def replay(d):
 sources={}
 pdf={}
 for f,u in SOURCES.items():
  p,b,pin=body(d,f,u)
  assert_(b.startswith(b'%PDF-'),f'{f}: original not PDF')
  sources[f]=pin;pdf[f]=p
 review=pdftext(pdf['FDA-K263879-review.pdf'],1)
 old=pdftext(pdf['FDA-K061805.pdf'],1)
 names=['dRVV Screen','dRVV Confirm']
 assert_('K263879' in review and 'K212183' in review and 'STA R Max 3' in review and all(n in review for n in names),'exact FDA review anchors absent')
 assert_('K061805' in old and all(n in old for n in names),'earlier FDA applicant summary anchors absent')
 assert_(sources['FDA-K263879-review.pdf']['sha256']=='2498f5219d53bafaf876c8670dda8324803aa5c6f91b895fb846496cf27a977b','review bytes differ from earlier app receipt')
 catalogue=pdftext(pdf['Stago-2025-NA.pdf'],36)
 older=[]
 for di,(model,unit,label) in GUDID.items():
  fname=f'NLM-{di}.json'; url=f'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di={di}'
  _,raw,pin=body(d,fname,url)
  device=json.loads(raw)['gudid']['device']
  prim={x['deviceId'] for x in device['identifiers']['identifier'] if x['deviceIdType']=='Primary'}
  units={x['deviceId'] for x in device['identifiers']['identifier'] if x['deviceIdType']=='Unit of Use'}
  subs=[(x['submissionNumber'],x['supplementNumber']) for x in device['premarketSubmissions']['premarketSubmission']]
  assert_(prim=={di} and units=={unit} and subs==[('K061805','000')] and device['versionModelNumber']==model and device['catalogNumber'] is None and device['companyName']=='DIAGNOSTICA STAGO',f'{di}: unexpected device/source role')
  assert_(device['brandName'].endswith('dRVV '+label),f'{di}: variant mismatch')
  hits=[l for l in catalogue.splitlines() if re.search(r'\b'+re.escape(model)+r'\b',l) and 'DRVV '+label in l]
  assert_(len(hits)==1,f'{model}: page no longer supports exact catalogue/variant pair')
  older.append({'brandAsFiled':device['brandName'],'labelerCompanyAsFiled':device['companyName'],'primaryDi':di,
                'unitOfUseDi':unit,'registryModelAsFiled':model,'registryCatalogueNumberAsFiled':None,
                'catalogueREFAsPublished':model,'cataloguePagePrinted':35,'cataloguePdfPage':36,
                'registryPremarketAsFiled':'K061805','registrySupplementAsFiled':'000',
                'recordPublishedDate':device['devicePublishDate'][:10],'registryPublicVersionDate':device['publicVersionDate'][:10],
                'source':pin})
 return {'olderRegistryCatalogueWitnesses':older,'sourceEvidence':sources,
         'newerReview':{'fdaDecision':'K263879','referencesSeparateAnalyzerDecision':'K212183','page':1},
         'olderDecisionWitness':{'fdaDecision':'K061805','sourceScope':'The older applicant PDF identifies the combined Screen/Confirm decision; the registry version/model records independently print its exact key.'},
         'boundary':'All three checked NLM records still print K061805; no K263879 UDI or precise package variant is inferred. Historical catalogue REF and NLM model agree, but the NLM catalogue field is blank and must not be overwritten. Do not infer current inventory, materials, import or ownership.'}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('captures',type=Path);p.add_argument('--expect',type=Path);a=p.parse_args()
 s=json.dumps(replay(a.captures),indent=2,ensure_ascii=False)+'\n'
 if a.expect and a.expect.read_text()!=s:raise SystemExit('related record receipt does not reproduce')
 if not a.expect:print(s,end='')
