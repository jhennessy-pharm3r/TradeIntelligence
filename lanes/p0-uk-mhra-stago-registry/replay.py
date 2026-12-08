"""Reconcile private originals into non-GMDN public index facts only."""
import hashlib,json,sys
from collections import Counter
from pathlib import Path

root=Path(__file__).parent
originals,out=map(Path,sys.argv[1:3])
pins=json.loads((root/'pins.json').read_text())
scope={
 49472:('Diagnostica Stago','France',43725,'Diagnostica Stago UK',90,192,188),
 50493:('Tcoag Ireland Ltd','Ireland',43725,'Diagnostica Stago UK',32,50,48),
 49616:('HemoSonics LLC','United States',27984,'QbD RepS UK Ltd.',5,11,11),
 55622:('BioCytex S.a.r.l','France',43725,'Diagnostica Stago UK',3,3,3),
}
files={}
for pin in pins:
 key=(pin['manufacturerId'],pin['endpoint'])
 assert key[0] in scope and key[1] in {'searchManufacturersById','searchDevicesByManufacturers'}
 assert pin['exactBytes'] and key not in files
 raw=(originals/f'{key[0]}-{key[1]}.json').read_bytes()
 assert len(raw)==pin['bytes'] and hashlib.sha256(raw).hexdigest()==pin['sha256']
 files[key]=json.loads(raw)
assert len(files)==8
rows=[]
all_dev=set();all_prod=set()
for uid,(name,country,rid,rep,dn,pn,nn) in scope.items():
 [m]=files[uid,'searchManufacturersById']
 assert (m['MAN_ORGANISATION_ID'],m['MAN_ORGANISATION_NAME'],m['MAN_COUNTRY'],
         m['REP_ORGANISATION_ID'],m['REP_NAME'],m['RELATIONSHIP'])==(uid,name,country,rid,rep,'UK Responsible Person')
 devices=files[uid,'searchDevicesByManufacturers']
 assert len(devices)==dn
 local_d=set();local_p=set();names=set();st=Counter()
 for d in devices:
  did=d['DEVICE_ID']
  assert d['MAN_ORGANISATION_ID']==uid and did not in all_dev
  all_dev.add(did);local_d.add(did)
  for x in d['PRODUCTS'] or []:
   pid=x['PRODUCT_ID']
   assert x['DEVICE_ID']==did and x['MAN_ORGANISATION_ID']==uid and pid not in all_prod
   all_prod.add(pid);local_p.add(pid)
   names.add(' '.join(x['BRAND_TRADE_NAME'].casefold().split()))
   st[x['REG_PRO_STATUS']]+=1
 assert len(local_d)==dn and len(local_p)==pn and len(names)==nn and st=={'Registered':pn}
 rows.append({'registryManufacturerId':uid,'registryManufacturerName':name,
   'manufacturerCountry':country,'responsiblePerson':rep,'responsiblePersonRegistryId':rid,
   'roleAsFiled':'UK Responsible Person','manufacturerRecordLastUpdatedAsFiled':m['LAST_UPDATED_DATE'],
   'deviceGroupRows':dn,'nestedBrandNameRegistrationRows':pn,'distinctDisplayedNameStrings':nn})
assert len(all_dev)==130 and len(all_prod)==256
out.write_text(json.dumps({'kind':'source-only','publisher':'MHRA','captureDateUtc':'2026-12-08',
 'deviceGroupRows':len(all_dev),'nestedBrandNameRegistrationRows':len(all_prod),
 'rows':rows},indent=2)+'\n')
print(f'Four exact manufacturers; {len(all_dev)} distinct groups; {len(all_prod)} distinct nested brand-name registration records.')
