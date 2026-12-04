import reporting from './lemgo-gleif-reporting.runtime.json' with {type:'json'};
import type {Claim,Route,Source} from './model.ts';

const record='org-tcoag-de';
export function lemgoGleifReporting(route:Route,claim:Claim,source:Source){
  const profile=claim.corporateProfile;
  if(route.page!=='organization'||route.record!==record||
     (route.jurisdiction!==''&&route.jurisdiction!=='DE')||
     claim.id!==record||claim.topic!=='organization'||claim.jurisdiction!=='DE'||claim.grain!=='Listed subsidiary'||
     claim.title!=='Tcoag Deutschland GmbH: listed subsidiary'||claim.date!==null||
     claim.originalId!=='Germany'||claim.status!=='documented'||claim.locator!=='Germany, subsidiaries directory'||
     claim.sourceId!=='tcoag-subsidiaries'||source.id!==claim.sourceId||
     source.url!=='https://www.tcoag.com/about-tcoag/location/subsidiaries/'||source.publisher!=='Tcoag'||
     source.accessMethod!=='first-party-record'||source.rights!=='link-only'||source.sha256!==null||
     profile?.kind!=='subsidiary'||profile.date!==null||profile.through!==null)return;
  return reporting;
}
