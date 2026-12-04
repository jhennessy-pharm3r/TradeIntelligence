import {dashboardGeography} from './dashboard-route.ts';
import {routeHref,type Route} from './model.ts';
import {readNetworkFilters} from './product-network.ts';
import {investigationKeys,readInvestigationScope,writeInvestigationScope,type InvestigationSelection} from './stago-investigation-scope.ts';

export const globalNetworkPath='#/global-network';
export const globalNetworkTitle='Global network';
const scopeKeys=new Set(['q','country','geo',...Object.values(investigationKeys)]);
const blockedPath=globalNetworkPath+'?scope=unavailable';
type NetworkScope={status:'valid';route:Route;geography:string;investigation?:InvestigationSelection}|{status:'blocked'};
const knownRegion=(value:string)=>value!=='ZZ'&&dashboardGeography('#/overview?geo='+encodeURIComponent(value));

export function readGlobalNetwork(hash:string):NetworkScope|null{
  const index=hash.indexOf('?');
  const path=index<0?hash:hash.slice(0,index);
  if(path!==globalNetworkPath){
    let decoded=path;
    try{decoded=decodeURIComponent(path);}catch{/* A reserved malformed path below still fails closed. */}
    const reserved=/^#\/?global-network(?:[/#?%]|$)/i;
    return reserved.test(path)||reserved.test(decoded)?{status:'blocked'}:null;
  }
  const raw=index<0?'':hash.slice(index+1);
  if(raw.includes('?'))return {status:'blocked'};
  try{decodeURIComponent(raw);}catch{return {status:'blocked'};}
  const p=new URLSearchParams(raw);
  if([...p.keys()].some(k=>!scopeKeys.has(k)||p.getAll(k).length!==1))return {status:'blocked'};
  const investigation=readInvestigationScope(hash);
  if(investigation.status==='blocked')return {status:'blocked'};
  const country=p.get('country')??'';
  // At initial entry only the syntax is known. Once the validated release is
  // available, the shell reapplies D1's published-jurisdiction guard.
  const filters=readNetworkFilters(hash,knownRegion(country)?[country]:[]);
  if(!filters||/[\p{Cc}\p{Cf}]/u.test(p.get('q')??''))return {status:'blocked'};
  const geography=knownRegion(p.get('geo')??'')||'';
  if(p.has('geo')&&!geography)return {status:'blocked'};
  return {status:'valid',route:{page:'overview',...filters,record:''},geography,...(investigation.status==='selected'?{investigation:investigation.selection}:{})};
}

export function globalNetworkHref(route:Pick<Route,'q'|'jurisdiction'>,geography:string,investigation?:InvestigationSelection){
  const q=routeHref({...route,page:'overview',record:''}).slice('#/overview'.length);
  const base=globalNetworkPath+q+(geography?(q?'&':'?')+'geo='+encodeURIComponent(geography):'');
  const target=investigation?writeInvestigationScope(base,investigation):base;
  return target&&readGlobalNetwork(target)?.status==='valid'?target:blockedPath;
}

/** Leave other readers' specific selectors where they belong. If their shared
 * fields conflict, do not convert a first-picked value into a new graph scope. */
export function globalNetworkEntryHref(hash:string){
  const source=readGlobalNetwork(hash);
  if(source)return source.status==='valid'?globalNetworkHref(source.route,source.geography,source.investigation):blockedPath;
  const index=hash.indexOf('?');
  if(index<0)return globalNetworkPath;
  const raw=hash.slice(index+1);
  const p=new URLSearchParams(raw);
  if(raw.includes('?')||raw.includes('#'))return blockedPath;
  try{decodeURIComponent(raw);}catch{return blockedPath;}
  const picked=new URLSearchParams();
  for(const [k,v] of p){
    if(scopeKeys.has(k))picked.append(k,v);
    else if(scopeKeys.has(k.toLowerCase()))return blockedPath;
  }
  if(!picked.size)return globalNetworkPath;
  const exact=readGlobalNetwork(globalNetworkPath+'?'+picked);
  if(exact?.status!=='valid')return blockedPath;
  // A legacy view cannot start honoring geography that it previously ignored.
  return globalNetworkHref(exact.route,dashboardGeography(hash),exact.investigation);
}
