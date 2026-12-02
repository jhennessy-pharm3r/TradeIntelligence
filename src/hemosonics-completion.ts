import local from '../lanes/b-i-hemosonics-reader/runtime.json' with {type:'json'};
import type {Claim,Route,Source} from './model.ts';

const {claimId,sourceId,year}=local.releaseAnchor;
export function hemosonicsCompletion(route:Route,claim:Claim,source:Source){
  const profile=claim.corporateProfile;
  if(route.page!=='organization'||route.record!==claimId||route.jurisdiction!==''||
     claim.id!==claimId||claim.topic!=='organization'||claim.jurisdiction!==null||
     claim.title!=='Stago acquires HemoSonics'||claim.grain!=='Reported acquisition'||
     claim.status!=='documented'||claim.date!==null||claim.originalId!==year||
     claim.relatedKey!==''||claim.facilityClaimId!==''||claim.locator!=='Page 2: acquisitions'||
     profile?.kind!=='acquisition'||profile.date!==year||profile.through!==null||
     claim.sourceId!==sourceId||source.id!==sourceId||source.publisher!=='Stago'||
     source.url!=='https://www.stago.com/sites/default/files/2023-07/Stago-ATO-Press-Release.pdf#page=2'||
     source.accessMethod!=='first-party-record'||source.rights!=='link-only'||source.sha256!==null)return;
  return local;
}
