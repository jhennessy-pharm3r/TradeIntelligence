"""Reconcile dated administrative recall IDs and exact lot tokens; never reprint safety instructions."""
from datetime import datetime
import hashlib,html,json,pathlib,re,sys
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.')
urls=dict(line.split('\t') for line in (root/'sources.tsv').read_text().splitlines())
def html_bytes(k):return (root/(k+'.html')).read_bytes()
def txt(v):return ' '.join(html.unescape(re.sub(r'<[^>]*>',' ',v)).split())
def date(v):return datetime.strptime(v,'%B %d, %Y').date().isoformat()
def pin(key):
 b=html_bytes(key)
 return {'publisherUrl':urls[key],'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
def only(d,k):return d[k]
def case(key,notice,rows,role_count=2):
 s=html_bytes(key).decode('utf-8')
 wk={txt(a):txt(b) for a,b in re.findall(r'<dt\b[^>]*>(.*?)</dt>\s*<dd\b[^>]*>(.*?)</dd>',s,re.I|re.S)
  if txt(a) in ('Starting date:','Posting date:','Hazard classification:','Identification number:','Source of recall:')}
 assert wk['Identification number:']==notice and wk['Source of recall:']=='Health Canada'
 assert s.count('Diagnostica Stago SAS')==role_count
 assert len(re.findall(r'<h5>Lot or serial number</h5>',s))==len(rows)
 orig=re.findall(r'<h5>Lot or serial number</h5>\s*<p>(.*?)</p>\s*<h5>Model or catalog number</h5>\s*<p>(.*?)</p>',s,re.I|re.S)
 assert len(orig)==len(rows)
 products=[]
 for (lot,model),(label,es,el) in zip(orig,rows,strict=True):
  assert txt(model)==es
  n=re.findall(r'\b([0-9]{6}\*?)',txt(lot))
  assert n==el
  no_list=not el
  if no_list:assert txt(lot).lower().startswith('more than 10 numbers')
  products.append({'reportedLabel':label,'catalogueAsPrinted':es,'lotTokensAsPrinted':el,'lotListing':'not itemized' if no_list else 'exact tokens'})
 return pin(key)|{'id':notice,'dateStarted':date(wk['Starting date:']),'datePosted':date(wk['Posting date:']),'hazardClass':wk['Hazard classification:'],'manufacturerRole':'Diagnostica Stago SAS, manufacturer as reported','sourceProductRows':products}
def fda(key,rid,event,ref,lots,ref_field):
 s=html_bytes(key).decode('utf-8')
 raw={txt(a):txt(b) for a,b in re.findall(r'<th\b[^>]*>(.*?)</th>\s*<td\b[^>]*>(.*?)</td>',s,re.I|re.S)
   if txt(a) in ('Date Initiated by Firm','Date Posted','Create Date','Recall Number','Recall Event ID','Code Information','Product')}
 assert raw['Recall Number']==rid and raw['Recall Event ID']==event
 if ref_field=='Product':
  assert re.search(r'(?:REF\s*|Product Code:\s*)'+ref+r'\b',raw['Product'],re.I)
 else:assert re.search(r'(?:REF\s*:?\s*)'+ref+r'\b',raw[ref_field],re.I)
 if lots is not None:
  exact=list(dict.fromkeys(re.findall(r'(?<![\d\w])(25\d{4})(?![\d\w])',raw['Code Information'])))
  assert exact==lots
 time={k:date(raw[k]) for k in ('Date Initiated by Firm','Create Date','Date Posted') if k in raw}
 assert set(time) in ({'Date Initiated by Firm','Create Date'},{'Date Initiated by Firm','Date Posted'})
 assert re.search(r'Class 2 Device Recall',s,re.I)
 return pin(key)|{'id':rid,'fdaEventId':event,'hazardClass':'Class II','catalogueAsPrinted':ref,'catalogueField':ref_field,'dateBySourceField':time,'exactLotTokensCompared':lots}
ca2018=case('ca2018','RA-68488',[('STA SYSTEM - LUPUS ANTICOAGULANT TESTING','00600',['251918','252751']),('STA-R EVOLUTION SYSTEM - STACLOT - LUPUS ANTICOAGULANT TESTING','00600',['251918','252751'])])
ca2019=case('ca2019','RA-71861',[('System Control N+P, STA - Coag Control N+P','678',['253145','253416','253655*','254040*','254206','254401','254573','254760']),('Unicalibrator, STA','675',['253180','253964','254721','255108'])])
ca2020=case('ca2020','RA-72725',[('STA - ImmunoDef VIII','728',[]),('STA - Deficient VIII','725',[])])
f600=fda('fda600','Z-0610-2019','81678','00600',['251918','252751'],'Product')
fneg=fda('fda600negative','Z-0611-2019','81678','00594',['251504','251916','252243','252364','252887','253211'],'Product')
f678=fda('fda678','Z-0738-2020','84402','00678',['253145','253416','253655','254040','254206','254401','254573','254760'],'Code Information')
f675=fda('fda675','Z-0737-2020','84402','00675',['253180','253964','254721','255108'],'Code Information')
f725=fda('fda725','Z-1699-2020','85167','00725',None,'Product')
matched={'00600':2,'00678':8,'00675':4}
for v,row in [(f600,ca2018['sourceProductRows'][0]),(f678,ca2019['sourceProductRows'][0]),(f675,ca2019['sourceProductRows'][1])]:
 assert v['catalogueAsPrinted']==row['catalogueAsPrinted'].zfill(5)
 assert v['exactLotTokensCompared']==[r.removesuffix('*') for r in row['lotTokensAsPrinted']]
 assert len(v['exactLotTokensCompared'])==matched[v['catalogueAsPrinted']]
assert not (set(f600['exactLotTokensCompared'])&set(fneg['exactLotTokensCompared']))
assert ca2018['sourceProductRows'][0]['lotTokensAsPrinted']==ca2018['sourceProductRows'][1]['lotTokensAsPrinted']
assert f725['catalogueAsPrinted']==ca2020['sourceProductRows'][1]['catalogueAsPrinted'].zfill(5)
assert all(r['lotListing']=='not itemized' for r in ca2020['sourceProductRows'])
l=html_bytes('license').decode(); assert 'https://open.canada.ca/en/open-government-licence-canada' in l and re.search(r'Recalls and Safety Alerts',l)
print(json.dumps({'scope':'Three dated Canadian notices and five FDA records, including one deliberately excluded product and one product-only context. Agency record grains and date labels are separate. No size of distribution, shipment, current market, importer, or clinical/reagent instruction inferred.',
 'canadianDatasetReuse':pin('license')|{'licence':'Open Government Licence – Canada','licenceUrl':'https://open.canada.ca/en/open-government-licence-canada'},
 'canadianNotices':[ca2018,ca2019,ca2020],'fdaProductRecords':[f600,fneg,f678,f675,f725],
 'qualifiedComparisons':[
  {'canada':'RA-68488','us':'Z-0610-2019','catalogue':'00600','exactUniqueLots':2,'scopeNote':'Two independently labelled Canadian system rows repeat exactly the same REF and two lot tokens; count each unique REF and lot once.'},
  {'canada':'RA-71861','us':'Z-0738-2020','catalogue':'00678','exactUniqueLots':8,'scopeNote':'Canada prints 678 and uses asterisks on two lot values. The numeric identifiers agree after zero-padding the reference and separating its editorial markers; marker meaning is not inferred.'},
  {'canada':'RA-71861','us':'Z-0737-2020','catalogue':'00675','exactUniqueLots':4,'scopeNote':'Canada prints 675. This is a separate product record within one FDA event.'}],
 'negativeOrPartial':[{'canada':'RA-68488','us':'Z-0611-2019','reason':'FDA same event, different catalogue and no overlap of lot tokens; not joined.'},
  {'canada':'RA-72725','us':'Z-1699-2020','reason':'Product-only overlap for 725/00725, no Canadian itemized lots were printed; no link to 728 and no exact lot match claimed.'}],
 'totals':{'canadianNotices':3,'fdaProductRecordsChecked':5,'fdaEvents':3,'exactRefLotPairs':14,'exactCrossJurisdictionProductComparisons':3,'canonicalAdmissions':0}},indent=2,ensure_ascii=False))
