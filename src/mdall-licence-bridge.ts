import {mdallClaimId,mdallClaims,type MdallScope} from './mdall-policy.ts';
import {routeHref,type Route} from './model.ts';

const pairs=new Map(mdallClaims.map(claim=>[claim.id,claim.mdallScope]));
export const canadianLicenceReferenceHref=routeHref({page:'regulation',jurisdiction:'CA',q:'',record:''});

export function admittedMdallBridgeId(scope:MdallScope,route:Route){
  const id=mdallClaimId(scope.licenceNumber,scope.deviceId);
  const admitted=pairs.get(id);
  if(route.page!=='products'||route.record!==id||!['','CA'].includes(route.jurisdiction)||!admitted||
     admitted.filedCompanyId!==scope.filedCompanyId||admitted.parentAudit.sha256!==scope.parentAudit.sha256||
     admitted.companyAudit.sha256!==scope.companyAudit.sha256)return;
  return id;
}

export function canonicalMdallReturnHref(id:string){
  if(pairs.has(id))return routeHref({page:'products',jurisdiction:'CA',q:'',record:id});
}
