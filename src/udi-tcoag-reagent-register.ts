import type {Route} from './model.ts';
import type {RegisterRow} from './udi-equipment-register.ts';
import source from './accessgudid-tcoag-reagents.runtime.json' with {type:'json'};

const publisher='National Library of Medicine / AccessGUDID';
const labeler='TCOAG IRELAND LIMITED';
const api='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?';
const iso=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s));
const normalized=(s:string)=>s.toLowerCase().replace(/™/g,'').trim().replace(/\s+/g,' ');
export function tcoagReagentLabelRows(route:Route,filedLabeler=''):RegisterRow[]{
 if(route.page!=='products'||route.jurisdiction!=='US'||route.record||(filedLabeler&&filedLabeler!==labeler))return [];
 if(source.length!==11||new Set(source.map(r=>r.primaryDi)).size!==11||new Set(source.map(r=>r.publicRecordKey)).size!==11||
    source.some(r=>!/^\d{14}$/.test(r.primaryDi)||!/^[a-f0-9-]{36}$/.test(r.publicRecordKey)||!/^T\d{4}$/.test(r.versionModel)||
      !/^[a-f0-9]{64}$/.test(r.sha256)||!Number.isSafeInteger(r.bytes)||r.bytes<=0||
      !iso(r.recordPublished)||!iso(r.versionDate)||!Number.isSafeInteger(r.versionNumber)||
      !(r.distributionStatus==='In Commercial Distribution'&&r.distributionEnd===null||
        r.distributionStatus==='Not in Commercial Distribution'&&r.distributionEnd!==null&&iso(r.distributionEnd))))return [];
 const q=normalized(route.q);
 return source.filter(r=>!q||q==='tcoag reagent labels'||
    [r.primaryDi,r.publicRecordKey,r.brand,r.versionModel,labeler].map(normalized).includes(q))
  .map(r=>({identity:{primaryDi:r.primaryDi,issuingAgency:'GS1',publicDeviceRecordKey:r.publicRecordKey,brand:r.brand,
    reportedLabeler:labeler,versionModelNumber:r.versionModel,catalogNumber:null,devicePublishDate:r.recordPublished,
    publicVersionNumber:r.versionNumber,publicVersionDate:r.versionDate},
    publisher,observedOn:'2026-12-08',termsUrl:'https://accessgudid.nlm.nih.gov/terms',
    access:{diUrl:api+'di='+r.primaryDi,keyUrl:api+'record_key='+r.publicRecordKey,locator:'gudid.device primary DI and public device record key',bytes:r.bytes,sha256:r.sha256},
    distribution:{status:r.distributionStatus,end:r.distributionEnd},
  }));
}
