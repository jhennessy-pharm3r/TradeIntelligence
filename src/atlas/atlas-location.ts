import {parseRoute,routeHref,type Route} from '../model.ts';
import {atlasIsAvailable,dashboardGeography,dashboardRouteHref} from '../dashboard-route.ts';
import {localContext,type LocalContextId} from './local-place-context.ts';
import {admittedAddressId} from './mapped-address-atlas.ts';
import {atlasLayerIds,defaultAtlasLayer,type AtlasLayerId} from './geographic-atlas-model.ts';

const localContextParam='at-atlas-local';
const basemapParam='at-atlas-basemap';
const layerParam='at-atlas-layer',searchParam='at-atlas-search',viewParam='at-atlas-view',addressParam='at-atlas-address';
const parse=(hash:string)=>hash.split('?',2);
const searchValue=(query:string)=>query.trim().slice(0,160);
export type AtlasLocation={layer:AtlasLayerId;search:string};

export function readAtlasLocation(hash:string,page:Route['page']):AtlasLocation{
  const q=new URLSearchParams(parse(hash)[1]);
  const requested=q.get(layerParam);
  return {layer:atlasLayerIds.find(key=>key===requested)??defaultAtlasLayer(page),search:searchValue(q.get(searchParam)??'')};
}

export function writeAtlasLocation(hash:string,page:Route['page'],state:Partial<AtlasLocation>){
  const [base,query]=parse(hash);
  const params=new URLSearchParams(query);
  if(state.layer&&atlasLayerIds.includes(state.layer)){
    if(state.layer!=='mapped-business-address')params.delete(localContextParam);
    if(state.layer===defaultAtlasLayer(page))params.delete(layerParam);else params.set(layerParam,state.layer);
  }
  if(state.search!==undefined){
    const term=searchValue(state.search);
    if(term)params.set(searchParam,term);else params.delete(searchParam);
  }
  return base+(params.size?'?'+params.toString():'');
}

export function readAtlasRegional(hash:string){
  const settings=new URLSearchParams(parse(hash)[1]).getAll(basemapParam);
  return !(settings.length===1&&settings[0]==='outline');
}
export function writeAtlasRegional(hash:string,regional:boolean){
  const [base,query]=parse(hash),params=new URLSearchParams(query);
  if(regional)params.delete(basemapParam);else params.set(basemapParam,'outline');
  return base+(params.size?'?'+params.toString():'');
}

export function atlasEvidenceHref(href:string,country:string,atlasHash:string,activeLayer?:AtlasLayerId){
  const [route,query]=parse(href);
  if(route!=='#/organization'&&route!=='#/trade')return href;
  const params=new URLSearchParams(query);
  if(/^[A-Z]{2}$/.test(country))params.set('geo',country);
  const source=new URLSearchParams(parse(atlasHash)[1]);
  // A drill from a named Atlas layer retains that explicit provenance, even
  // when the Atlas list URL uses its implicit default. Canonical hrefs remain
  // distinguishable from the same record opened by the map's evidence table.
  const requested=activeLayer??source.get(layerParam);
  if(atlasLayerIds.some(key=>key===requested))params.set(layerParam,requested!);
  const search=searchValue(source.get(searchParam)??'');
  if(search)params.set(searchParam,search);
  const scope=readAtlasWorkspace(atlasHash);
  if(scope.workspace)params.set(viewParam,'workspace');
  if(!readAtlasRegional(atlasHash))params.set(basemapParam,'outline');
  if(activeLayer==='mapped-business-address'&&params.get('record')===admittedAddressId&&scope.address===admittedAddressId)params.set(addressParam,admittedAddressId);
  return route+(params.size?'?'+params.toString():'');
}

export function readAtlasWorkspace(hash:string){
  const params=new URLSearchParams(parse(hash)[1]);
  return {workspace:params.getAll(viewParam).length===1&&params.get(viewParam)==='workspace',
    address:params.getAll(addressParam).length===1&&params.get(addressParam)===admittedAddressId?admittedAddressId:''};
}

export function writeAtlasWorkspace(hash:string,state:Partial<{workspace:boolean;address:string}>){
  const [base,query]=parse(hash);
  const params=new URLSearchParams(query);
  if(state.workspace!==undefined){
    if(state.workspace)params.set(viewParam,'workspace');else {params.delete(viewParam);params.delete(localContextParam);}
  }
  if(state.address!==undefined){
    if(state.address===admittedAddressId)params.set(addressParam,admittedAddressId);else {params.delete(addressParam);params.delete(localContextParam);}
  }
  return base+(params.size?'?'+params.toString():'');
}


export function readLocalAtlasContext(hash:string):LocalContextId|''{
  const x=new URLSearchParams(parse(hash)[1]).getAll(localContextParam);
  return x.length===1&&x[0]===localContext.id?localContext.id:'';
}
export function writeLocalAtlasContext(hash:string,context:LocalContextId|''){
  const [base,query]=parse(hash),params=new URLSearchParams(query);
  if(context===localContext.id)params.set(localContextParam,context);else params.delete(localContextParam);
  return base+(params.size?'?'+params.toString():'');
}

/** A deliberate public copy target; never use the current URL as the share text. */
export function atlasWorkspacePermalink(href:string,visibleSelectedAddress:string){
  let url:URL;try{url=new URL(href);}catch{return '';}
  if(url.protocol!=='https:'&&url.protocol!=='http:')return '';
  const scope=readAtlasWorkspace(url.hash);
  const page=parseRoute(url.hash).page;
  if(!scope.workspace||!atlasIsAvailable(page))return '';
  const route:Route={page,q:'',jurisdiction:'',record:''};
  const geography=dashboardGeography(url.hash);
  const source=new URLSearchParams(parse(url.hash)[1]);
  const requested=source.getAll(layerParam);
  const layer=atlasLayerIds.find(key=>requested.length===1&&requested[0]===key)??defaultAtlasLayer(page);
  const address=layer==='mapped-business-address'&&(!geography||geography==='DE')&&
    scope.address===admittedAddressId&&visibleSelectedAddress===admittedAddressId?admittedAddressId:'';
  const base=geography?dashboardRouteHref(route,geography):routeHref(route);
  url.hash=writeAtlasRegional(writeAtlasWorkspace(writeAtlasLocation(base,page,{layer}),{workspace:true,address}),readAtlasRegional(url.hash));
  url.search='';url.username='';url.password='';
  return url.href;
}
