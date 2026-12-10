import local from '../lanes/b-c-i-uk-stago-reader/runtime.json' with {type:'json'};
import historical from './uk-tcoag-historical.runtime.json' with {type:'json'};
import administrativeIndex from './uk-stago-administrative-index.runtime.json' with {type:'json'};
import type {Route} from './model.ts';
import controlFilings from '../lanes/b-uk-stago-psc-20261210/receipt.json' with {type:'json'};

export function ukStagoEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction===local.jurisdiction)return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export function ukStagoEvidence(route:Route){
  if(ukStagoEvidenceMode(route)!=='support')return;
  const q=route.q.trim().toLowerCase();
  const {issuer,companyOverview:company,incorporationIndex:index,incorporationCertificate:certificate}=local;
  const terms=[issuer,company.companyNumber,company.registeredNameAsDisplayed,company.companyTypeAsDisplayed,
    company.incorporationDate,index.filingCategoryCode,certificate.companyNumberAsPrinted,
    ...company.registeredSic.flatMap(({code,labelAsDisplayed})=>[code,labelAsDisplayed])];
  const exactControlCode=controlFilings.companyNumber===company.companyNumber&&controlFilings.filings.some(f=>f.code.toLowerCase()===q);
  return (!q||exactControlCode||terms.some(v=>v.toLowerCase().includes(q)))?local:undefined;
}

export const ukHistoricalStagoKey=historical.ukRegister.companyNumber;

export function ukHistoricalStagoEvidence(route:Route){
  if(ukStagoEvidenceMode(route)!=='support')return;
  const {companyNumber,registeredName,priorName}=historical.ukRegister;
  const q=route.q.trim().toLowerCase();
  if([companyNumber,registeredName.toLowerCase(),priorName.name.toLowerCase()].includes(q))return historical;
}

export function ukStagoAdministrativeIndex(route:Route){
  const exact=ukStagoEvidence(route)?.companyOverview;
  if(exact?.companyNumber!==administrativeIndex.companyNumber||
     exact.registeredNameAsDisplayed!==administrativeIndex.companyNameAsIndexed||
     ukHistoricalStagoEvidence(route))return;
  return administrativeIndex;
}

export function ukStagoControlFilings(route:Route){
  const company=ukStagoEvidence(route)?.companyOverview;
  if(company?.companyNumber!==controlFilings.companyNumber||company.registeredNameAsDisplayed!==controlFilings.companyName||ukHistoricalStagoEvidence(route))return;
  return controlFilings;
}
