#!/usr/bin/env python3
"""Build the tiny public listing/older-label comparison from two audited receipts."""
import argparse
import hashlib
import json
from pathlib import Path
HERE=Path(__file__).resolve().parent
SOURCE=HERE.parent/'d-g-i-fda-weekly-listings-dec07-20261211'
PINS={
 'weekly-receipt.json':'3f2df3e590f24f07c88308c7bcfa515e8ea23003605fde2524b030fafbe3c85d',
 'related-receipt.json':'d141d2bef6b9cb224e5b77e0d324b2fcc00081ef0206ef669f4e5f4ba495f45d',
}
def project():
 data={}
 for name,h in PINS.items():
  b=(SOURCE/name).read_bytes()
  if hashlib.sha256(b).hexdigest()!=h:raise ValueError(f'{name}: FDA evidence input changed')
  data[name]=json.loads(b)
 w=data['weekly-receipt.json']; l=data['related-receipt.json']
 exact=w['exactK263879Listing']
 if exact['premarketNumberAsFiled']!='K263879' or exact['establishmentTypeIdsAsFiled']!=['11'] or len(exact['proprietaryNames'])!=2 or not all(x['applicationAsFiled']=='K263879' for x in exact['proprietaryNames']):
  raise ValueError('unexpected FDA listing grain or role')
 variants=l['olderRegistryCatalogueWitnesses']
 if len(variants)!=3 or len({v['primaryDi'] for v in variants})!=3 or any(v['registryPremarketAsFiled']!='K061805' or v['registryCatalogueNumberAsFiled'] is not None for v in variants):
  raise ValueError('historical FDA and NLM models cannot be treated as new identities')
 m=w['newSnapshotSources']
 src=[{k:x[k] for k in ('member','url','sha256','packagingDateUnzoned')} for x in m if x['member'] in {'registration_listing.txt','listing_estabtypes.txt','Listing_Proprietary_Name.txt','Listing_PCD.txt'}]
 if len(src)!=4 or {s['packagingDateUnzoned'] for s in src}!={'2026-12-07'}:raise ValueError('incomplete same-week source set')
 return {'auditedReceiptSha256':PINS,
         'newListing':{**{k:exact[k] for k in ('establishmentFei','registrationListingId','fileId','registrationListingLogicalRecord','premarketNumberAsFiled','productCodeAsFiled')},
           'roleCodeAsFiled':'11','roleName':'Complaint File Establishment','packagingDate':'2026-12-07',
           'proprietaryNames':[{'name':x['literalProprietaryName'],'sourceLocators':x['sourceLocators']} for x in exact['proprietaryNames']],
           'sources':src},
         'olderReferencedModels':[{k:x[k] for k in ('brandAsFiled','primaryDi','unitOfUseDi','registryModelAsFiled','registryCatalogueNumberAsFiled','catalogueREFAsPublished','registryPremarketAsFiled','registryPublicVersionDate','source')} for x in variants],
         'olderCatalogue':{k:l['sourceEvidence']['Stago-2025-NA.pdf'][k] for k in ('url','sha256')},
         'boundaries':['The weekly archive gives no model-level or DI-specific assignment for K263879.',
                       'All three checked older records list K061805. Their NLM catalogue-number fields are blank; the dated manufacturer catalogue is the source of the printed references.']}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args()
 s=json.dumps(project(),indent=2,ensure_ascii=False)+'\n'
 if args.check and (HERE/'runtime.json').read_text()!=s:raise SystemExit('dRVV runtime projection differs')
 if not args.check:print(s,end='')
