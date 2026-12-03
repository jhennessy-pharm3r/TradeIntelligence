import destiny from '../lanes/d-i-accessgudid-destiny/receipt.json' with {type:'json'};
import equipment from './accessgudid-tcoag-equipment.runtime.json' with {type:'json'};
import analyzerAndSoftware from './accessgudid-analyzer-software.runtime.json' with {type:'json'};
import instrument from './accessgudid-stago-instrument.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

type Original = {url:string;locator:string;bytes:number;sha256:string};
type FiledIdentity = {
  primaryDi:string;issuingAgency:string;publicDeviceRecordKey:string;brand:string;reportedLabeler:string;
  versionModelNumber:string;catalogNumber:string|null;devicePublishDate:string;publicVersionNumber:number;publicVersionDate:string;
};

function project(row:{identity:FiledIdentity;captures:{di:Original;record_key:Original}},
  publisher:string,observedOn:string,termsUrl:string){
  const {primaryDi,issuingAgency,publicDeviceRecordKey,brand,reportedLabeler,versionModelNumber,
    catalogNumber,devicePublishDate,publicVersionDate,publicVersionNumber}=row.identity;
  const {di,record_key}=row.captures;
  return {identity:{primaryDi,issuingAgency,publicDeviceRecordKey,brand,reportedLabeler,versionModelNumber,
    catalogNumber,devicePublishDate,publicVersionDate,publicVersionNumber},publisher,observedOn,
    access:{diUrl:di.url,keyUrl:record_key.url,locator:di.locator,bytes:di.bytes,sha256:di.sha256},termsUrl};
}

export type SupportingLabel=ReturnType<typeof project>&{
  scopeLabel?:string;
  instrumentWitness?:{url:string;locator:string;observedOn:string;sha256:string};
};
export const separatelyReviewedInstrument:SupportingLabel=instrument;
// The as-filed labeler is not joined to an entity and is not in the Stago Group release.
const labels:SupportingLabel[]=[
  project(destiny,destiny.publisher,destiny.capturedOnUtc,destiny.references.terms),
  ...equipment,
  ...analyzerAndSoftware,
];

export function supportingAccessGudidMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  return route.jurisdiction==='US'?'support':route.jurisdiction===''?'entry':'none';
}

export function supportingAccessGudidEvidence(route:Route){
  if(supportingAccessGudidMode(route)!=='support')return [];
  const q=route.q.trim().toLowerCase();
  return labels.filter(({identity:i,publisher})=>!q||[i.primaryDi,i.issuingAgency,i.publicDeviceRecordKey,
    i.brand,i.reportedLabeler,i.versionModelNumber,i.catalogNumber??'',i.devicePublishDate,i.publicVersionDate,publisher]
    .some(field=>field.toLowerCase().includes(q)));
}
