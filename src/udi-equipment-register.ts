import scope from '../lanes/d-udi-equipment-screen/runtime.json' with {type:'json'};
import {supportingAccessGudidEvidence,supportingAccessGudidMode,type SupportingLabel} from './accessgudid-destiny.ts';
import type {Release,Route} from './model.ts';

type RegisterIdentity=Omit<SupportingLabel['identity'],'publicVersionNumber'>&{publicVersionNumber:number|null};
type RegisterAccess=Omit<SupportingLabel['access'],'keyUrl'|'bytes'>&{keyUrl:string|null;bytes:number|null};
export type RegisterRow=Omit<SupportingLabel,'identity'|'access'>&{
  identity:RegisterIdentity;access:RegisterAccess;publishedClaimId?:string;sourceCode?:string;
};
const terms='https://accessgudid.nlm.nih.gov/terms';
const diURL=(di:string)=>'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di;
const pair=(di:string,key:string)=>di+':'+key;
const expectedPrior=new Set(scope.previousExactPairs.map(i=>pair(i.primaryDi,i.publicRecordKey)));
const sha=(s:string|null):s is string=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export const udiRegisterScope=scope.scope;

function canonicalRows(release:Release):RegisterRow[]{
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  return release.claims.flatMap(claim=>{
    const i=claim.udiScope;
    if(!i||!claim.date||claim.topic!=='products'||claim.jurisdiction!=='US'||
      !expectedPrior.has(pair(claim.originalId,i.publicRecordKey)))return [];
    const s=sources.get(claim.sourceId);
    if(!s||s.accessMethod!=='original-bytes'||s.url!==diURL(claim.originalId)||!sha(s.sha256))return [];
    return [{identity:{primaryDi:claim.originalId,publicDeviceRecordKey:i.publicRecordKey,
      issuingAgency:i.issuingAgency,brand:i.brand,reportedLabeler:i.labeler,versionModelNumber:i.model,
      catalogNumber:i.catalogNumber,devicePublishDate:claim.date,publicVersionDate:i.publicVersionDate,
      publicVersionNumber:i.publicVersionNumber??null},publisher:s.publisher,observedOn:s.retrievedAt,
      access:{diUrl:s.url,keyUrl:null,bytes:null,sha256:s.sha256,locator:claim.locator},
      termsUrl:terms,publishedClaimId:claim.id}];
  });
}

function exactRoster(release:Release):RegisterRow[]{
  const prior: RegisterRow[]=[
    ...supportingAccessGudidEvidence({page:'products',jurisdiction:'US',q:'',record:''}),
    ...canonicalRows(release)
  ];
  const pairs=prior.map(row=>pair(row.identity.primaryDi,row.identity.publicDeviceRecordKey));
  if(expectedPrior.size!==17||pairs.length!==17||new Set(pairs).size!==17||
      pairs.some(key=>!expectedPrior.has(key)))return [];
  const n=scope.newInstrument;
  if(scope.scope.admitted!==18||!sha(n.sha256)||n.diUrl!==diURL(n.primaryDi)||
    n.keyUrl!=='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+n.publicRecordKey||
    prior.some(row=>[row.identity.primaryDi,row.identity.publicDeviceRecordKey].some(v=>v===n.primaryDi||v===n.publicRecordKey)))return [];
  return [...prior,{identity:{primaryDi:n.primaryDi,publicDeviceRecordKey:n.publicRecordKey,issuingAgency:n.issuer,
     brand:n.brand,reportedLabeler:n.labeler,versionModelNumber:n.model,catalogNumber:null,
     devicePublishDate:n.publishedOn,publicVersionNumber:n.version,publicVersionDate:n.versionOn},
    publisher:n.publisher,observedOn:n.retrievedOn,termsUrl:n.termsUrl,sourceCode:n.sourceCode,
    access:{diUrl:n.diUrl,keyUrl:n.keyUrl,bytes:n.bytes,locator:n.locator,sha256:n.sha256}}];
}

export function udiRegister(release:Release,route:Route,filedLabeler=''){
  const mode=supportingAccessGudidMode(route);
  if(mode!=='support')return {mode,rows:[],labelers:[],available:0};
  const roster=exactRoster(release);
  const q=route.q.trim().toLowerCase();
  const labelers=[...new Set(roster.map(row=>row.identity.reportedLabeler))].sort();
  const rows=roster.filter(({identity:i,publisher})=>
    (!filedLabeler||i.reportedLabeler===filedLabeler)&&
    (!q||i.primaryDi===q||i.publicDeviceRecordKey===q||[i.issuingAgency,i.brand,i.reportedLabeler,
      i.versionModelNumber,i.catalogNumber??'',i.devicePublishDate,i.publicVersionDate,publisher]
      .some(field=>field.toLowerCase().includes(q))));
  return {mode,rows,labelers,available:roster.length};
}
