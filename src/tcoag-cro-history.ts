import context from '../lanes/b-i-ie-tcoag-cro-reader/runtime.json' with {type:'json'};
import filingIndex from './tcoag-cro-filing-index.runtime.json' with {type:'json'};
import type {Claim,Route,Source} from './model.ts';

const record='org-tcoag-ie';
export function tcoagCroHistory(route:Route,claim:Claim,source:Source){
  const profile=claim.corporateProfile;
  if(route.page!=='organization'||route.record!==record||claim.id!==record||
     claim.topic!=='organization'||claim.jurisdiction!=='IE'||claim.grain!=='Reported group affiliation'||
     claim.title!=='Tcoag Ireland Limited: group company formed'||claim.date!==null||
     claim.originalId!=='2010'||claim.status!=='documented'||claim.locator!=='Milestones, 2010'||
     claim.sourceId!=='stago-milestones'||source.id!==claim.sourceId||
     source.url!=='https://www.stago.com/stago-group/key-figures/'||source.publisher!=='Stago'||
     source.accessMethod!=='first-party-record'||source.rights!=='link-only'||source.sha256!==null||
     profile?.kind!=='group-affiliation'||profile.date!=='2010'||profile.through!==null)return;
  if(route.jurisdiction!==''&&route.jurisdiction!=='IE')return;
  return context;
}

export function tcoagCroOrganizationEvidence(route:Route,claim:Claim,source:Source){
  const history=tcoagCroHistory(route,claim,source);
  if(!history)return;
  const filing=history.notice.companyNumberAsShown===filingIndex.companyNumber&&
    history.register.companyNumberAsShown===filingIndex.companyNumber?filingIndex:undefined;
  return {history,filing};
}
