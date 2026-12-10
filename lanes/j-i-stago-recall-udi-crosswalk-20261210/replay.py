"""Reconcile three exact FDA reference-to-model witnesses and a negative control.
No GMDN or D&B fields, clinical procedures or source reproductions are projected.
"""
import hashlib,json,pathlib,re,subprocess,sys
a=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
b=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '../ca-fda-historical-recall-20261210')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
api='https://accessgudid.nlm.nih.gov/api/v2/devices/lookup.json?di='
refmap={
 '00600':('03607450006001','Staclot® LA',50,'Staclot LA','Z-0610-2019','fda600',False),
 '00675':('13607450006756','STA® - Unicalibrator',57,'STA-Unicalibrator','Z-0737-2020','fda675',True),
 '00678':('03607450006780','STA® - System Control N + P',58,'STA-System Control N+P','Z-0738-2020','fda678',True)}
prior=json.loads((b/'receipt.json').read_text()) if b.is_dir() else json.loads(b.read_text())
byid={x['id']:x for x in prior['fdaProductRecords']}
cat=a/'stago2024.pdf';cat_sha='e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953'
assert sha(cat)==cat_sha
catalogue_url='https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf'
def n(di):
 p=a/(di+'.json')
 payload=json.loads(p.read_bytes())['gudid']['device']
 ids=[{'id':i['deviceId'],'role':i['deviceIdType'],'agency':i['deviceIdIssuingAgency']} for i in payload['identifiers']['identifier']]
 assert len([i for i in ids if i['role']=='Primary'])==1 and all(i['agency']=='GS1' for i in ids)
 assert payload['catalogNumber'] is None and payload['companyName']=='DIAGNOSTICA STAGO'
 return {'lookupUrl':api+di,'bytes':p.stat().st_size,'sha256':sha(p),'publicRecordKey':payload['publicDeviceRecordKey'],'brand':payload['brandName'],'versionOrModel':payload['versionModelNumber'],'catalogueNumber':None,'labelerName':payload['companyName'],'publicVersionNumber':payload['publicVersionNumber'],'publicVersionDate':payload['publicVersionDate'].split('T')[0],'identifiers':ids}
def fda_exact(name,record,di):
 f=b/(name+'.html') if b.is_dir() else a/(name+'.html')
 if not f.is_file():return None
 assert sha(f)==byid[record]['sha256']
 s=f.read_text()
 scope=re.findall(r'<th\b[^>]*>Code Information</th>\s*<td\b[^>]*>(.*?)</td>',s,re.S|re.I)
 assert len(scope)==1
 return '(01)'+di in scope[0]
positive=[]
for code,(di,name,page,catname,fid,fname,exact) in refmap.items():
 r=n(di);assert r['brand']==name and r['versionOrModel']==code
 assert any(i['role']=='Primary' and i['id']==di for i in r['identifiers'])
 text=subprocess.check_output(['pdftotext','-f',str(page),'-l',str(page),'-layout',str(cat),'-'],stderr=subprocess.DEVNULL).decode()
 assert re.search(r'(?m)^\s*'+code+r'\b',text) and catname in text
 assert byid[fid]['catalogueAsPrinted']==code
 found=fda_exact(fname,fid,di)
 assert (found==exact),'FDA Code Information must be independently supplied and checked'
 positive.append({'catalogueAsPrinted':code,'catalogueProductLabel':catname,'cataloguePhysicalPage':page,'fdaRecallRecord':fid,
  'fdaRecallRecordUrl':byid[fid]['publisherUrl'],'fdaRecallRecordSha256':byid[fid]['sha256'],
  'relationship':'exact recall-stated primary DI' if exact else 'catalogue/model context; no FDA recall-stated DI for this item',
  'publicRegistry':r})
r=n('03607450006759');other=next(x['publicRegistry'] for x in positive if x['catalogueAsPrinted']=='00675')
assert r['publicRecordKey']==other['publicRecordKey'] and r['sha256']==other['sha256']
assert len(r['identifiers'])==2 and r['identifiers'][1]=={'id':'03607450006759','role':'Unit of Use','agency':'GS1'}
negative=n('03607450005943')
assert negative['versionOrModel']=='00594' and negative['brand']=='Staclot® LA 20' and negative['publicRecordKey']!=positive[0]['publicRegistry']['publicRecordKey']
print(json.dumps({'scope':'Four public registry records, three manufacturer catalogue contexts and two exact recall-stated primary DIs. Version or Model is not the NLM Catalogue Number field. Current authorizations, commercial availability, clinical suitability, Canadian DI status, directions for use and shipment are not established.',
 'catalogueSource':{'url':catalogue_url,'sha256':cat_sha,'bytes':cat.stat().st_size},
 'registryAttribution':'AccessGUDID (NLM and FDA). This use is not endorsed by NLM, NIH, HHS or the FDA. GMDN content and D&B fields are excluded.',
 'terms':'https://accessgudid.nlm.nih.gov/terms','positive':positive,
 'unitOfUseLookup':{'sameRecord':r['publicRecordKey'],'reportedRole':'Unit of Use','id':'03607450006759','lookupUrl':r['lookupUrl'],'sha256':r['sha256'],'addsDeviceRecord':False},
 'distinctNegative':{'reason':'Separate model 00594 under the same FDA event, not an exact Canadian RA-68488 lot or product link. No current manufacturer-catalogue assertion is made for this excluded record.','fdaProductRecord':'Z-0611-2019','publicRegistry':negative},
 'totals':{'originalRegistryResponses':5,'distinctPrimaryRegistryRecords':4,'catalogueContexts':3,'exactRecallPrintedPrimaryDis':2,'catalogueModelOnlyLinks':1,'additionalCanonicalRecords':0}},ensure_ascii=False,indent=2))
