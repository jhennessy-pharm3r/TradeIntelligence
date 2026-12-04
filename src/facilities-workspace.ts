import {dashboardGeography,dashboardRouteHref} from './dashboard-route.ts';
import {selectedFacilityEvidence} from './fda-facility-evidence.ts';
import {parseRoute,type Route} from './model.ts';

export const facilitiesTitle='Facilities & Operations';

const modeKey='org-view';
const facilityMode='facilities';
const organizationHash='#/organization';

export function readsFacilitiesWorkspace(hash:string){
  const [path,query]=hash.split('?',2);
  const values=new URLSearchParams(query).getAll(modeKey);
  return path===organizationHash&&hash.indexOf('?')===hash.lastIndexOf('?')&&values.length===1&&values[0]===facilityMode;
}

export function keepFacilitiesWorkspace(href:string, enabled:boolean){
  const [path,query]=href.split('?',2);
  if(path!==organizationHash||!enabled)return href;
  const params=new URLSearchParams(query);
  params.set(modeKey,facilityMode);
  return path+'?'+params.toString();
}

export function facilitiesWorkspaceHref(route:Route,geography:string){
  return keepFacilitiesWorkspace(dashboardRouteHref({...route,page:'organization',record:''},geography),true);
}

/** A private in-app presentation hint only; never call this for public permalinks. */
export function facilitiesAtlasEvidenceHref(href:string){
  const [path,query]=href.split('?',2);
  if(path!==organizationHash)return href;
  const p=new URLSearchParams(query);
  if(p.getAll('record').length!==1||p.getAll('country').length!==1||p.get('country')!=='US')return href;
  if(selectedFacilityEvidence(parseRoute(href))?.kind!=='facility')return href;
  return keepFacilitiesWorkspace(href,true);
}

/** Keep geography as a visual scope; a different FEI never inherits a previous Atlas point. */
export function facilityCompanionHref(route:Route,currentHash:string){
  return keepFacilitiesWorkspace(dashboardRouteHref(route,dashboardGeography(currentHash)),readsFacilitiesWorkspace(currentHash));
}
