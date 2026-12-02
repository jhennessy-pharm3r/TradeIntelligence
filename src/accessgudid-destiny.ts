import receipt from '../lanes/d-i-accessgudid-destiny/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

// This is not in the Stago Group release. The labeler string is not joined to any entity.
const {primaryDi,issuingAgency,publicDeviceRecordKey,brand,reportedLabeler,versionModelNumber,
  catalogNumber,devicePublishDate,publicVersionDate,publicVersionNumber}=receipt.identity;
const {di,record_key}=receipt.captures;
const identity={primaryDi,issuingAgency,publicDeviceRecordKey,brand,reportedLabeler,versionModelNumber,
  catalogNumber,devicePublishDate,publicVersionDate,publicVersionNumber};

export function destinyMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  return route.jurisdiction==='US'?'support':route.jurisdiction===''?'entry':'none';
}

export function destinyEvidence(route:Route){
  if(destinyMode(route)!=='support')return;
  const q=route.q.trim().toLowerCase();
  const terms=[primaryDi,issuingAgency,publicDeviceRecordKey,brand,reportedLabeler,versionModelNumber,
    devicePublishDate,publicVersionDate,receipt.publisher];
  if(!q||terms.some(field=>field.toLowerCase().includes(q)))return {identity,publisher:receipt.publisher,
    observedOn:receipt.capturedOnUtc,access:{diUrl:di.url,keyUrl:record_key.url,locator:di.locator,
      bytes:di.bytes,sha256:di.sha256},termsUrl:receipt.references.terms};
}
