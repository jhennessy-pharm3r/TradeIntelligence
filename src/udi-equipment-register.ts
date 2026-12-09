import scope from '../lanes/d-udi-equipment-screen/runtime.json' with {type:'json'};
import {supportingAccessGudidEvidence,supportingAccessGudidMode,separatelyReviewedInstrument,type SupportingLabel} from './accessgudid-destiny.ts';
import type {Release,Route} from './model.ts';

type RegisterIdentity=Omit<SupportingLabel['identity'],'publicVersionNumber'>&{publicVersionNumber:number|null};
type RegisterAccess=Omit<SupportingLabel['access'],'keyUrl'|'bytes'>&{keyUrl:string|null;bytes:number|null};
export type RegisterRow=Omit<SupportingLabel,'identity'|'access'>&{
  identity:RegisterIdentity;access:RegisterAccess;publishedClaimId?:string;
  publicRecordKeyProof?:{url:string;locator:string;bytes:number};
  distribution?:{status:string;end:string|null};
};
const terms='https://accessgudid.nlm.nih.gov/terms';
const diURL=(di:string)=>'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di;
const pair=(di:string,key:string)=>di+':'+key;
const expectedPrior=new Set(scope.previousExactPairs.map(i=>pair(i.primaryDi,i.publicRecordKey)));
// Only the four ordinary-equipment pairs in lanes/d-i-accessgudid-equipment/receipt.json.
// Keep the full receipt audit-only; the test compares these exact minimal pins to it.
const approvedKeyProofs=[
  ['03607450589900','e3cceeea-2c45-4ce7-9b7b-feb99bb9ca4b','675901a437e49da8ccb372df666eb7b0127993009dfcd7cf8e96a1e712420014',2537],
  ['03607450590265','d6ff690a-4515-4d03-93c8-3e084dcccd9f','965094df748e7d50c6def9b3ecf3dac067cf304d44128ce526179e8e415584db',2860],
  ['03607450590135','c16c4828-7b0c-4239-8162-085c94c8c963','0f648739ea88ff779cd2cfacba77a7a22b144d2ab34359ccf63887fc1e6f2093',2804],
  ['03607450581041','9449a7e5-6de9-4029-899b-c844c0166d14','ac09dab13b6210f21345d9421d2e31300249d9fba075d57ee62fceb81dcb5761',2640],
] as const;
const publicRecordKeyLocator='gudid.device.publicDeviceRecordKey';
const sha=(s:string|null):s is string=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
// This runtime projection adds one exact held ordinal; the original screen stays immutable.
export const udiRegisterScope={...scope.scope,admitted:scope.scope.admitted+1,scopeUnresolved:scope.scope.scopeUnresolved-1};

function canonicalRows(release:Release):RegisterRow[]{
  const sources=new Map(release.sources.map(s=>[s.id,s]));
  return release.claims.flatMap(claim=>{
    const i=claim.udiScope;
    if(!i||!claim.date||claim.topic!=='products'||claim.jurisdiction!=='US'||
      !expectedPrior.has(pair(claim.originalId,i.publicRecordKey)))return [];
    const s=sources.get(claim.sourceId);
    if(!s||s.accessMethod!=='original-bytes'||s.url!==diURL(claim.originalId)||!sha(s.sha256))return [];
    const proof=claim.id==='gudid-'+claim.originalId&&i.issuingAgency==='GS1'&&i.catalogNumber===null&&s.retrievedAt==='2026-12-02'
      ?approvedKeyProofs.find(([di,key,hash])=>claim.originalId===di&&i.publicRecordKey===key&&s.sha256===hash)
      :undefined;
    return [{identity:{primaryDi:claim.originalId,publicDeviceRecordKey:i.publicRecordKey,
      issuingAgency:i.issuingAgency,brand:i.brand,reportedLabeler:i.labeler,versionModelNumber:i.model,
      catalogNumber:i.catalogNumber,devicePublishDate:claim.date,publicVersionDate:i.publicVersionDate,
      publicVersionNumber:i.publicVersionNumber??null},publisher:s.publisher,observedOn:s.retrievedAt,
      access:{diUrl:s.url,keyUrl:null,bytes:null,sha256:s.sha256,locator:claim.locator},
      termsUrl:terms,publishedClaimId:claim.id,
      ...(proof?{publicRecordKeyProof:{
        url:'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+proof[1],
        locator:publicRecordKeyLocator,bytes:proof[3],
      }}:{})}];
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
  const additional=separatelyReviewedInstrument;
  const i=additional.identity;
  if(scope.scope.admitted!==prior.length||!additional.instrumentWitness||i.catalogNumber!==null||
      prior.some(r=>r.identity.primaryDi===i.primaryDi||r.identity.publicDeviceRecordKey===i.publicDeviceRecordKey)||
      release.claims.some(c=>c.udiScope&&(c.originalId===i.primaryDi||c.udiScope.publicRecordKey===i.publicDeviceRecordKey)))
    return [];
  return [...prior,additional];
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
