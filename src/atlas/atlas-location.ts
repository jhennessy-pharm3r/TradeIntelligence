import type {Route} from '../model.ts';
import {admittedAddressId} from './mapped-address-atlas.ts';
import {atlasLayerIds,defaultAtlasLayer,type AtlasLayerId} from './geographic-atlas-model.ts';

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
    if(state.layer===defaultAtlasLayer(page))params.delete(layerParam);else params.set(layerParam,state.layer);
  }
  if(state.search!==undefined){
    const term=searchValue(state.search);
    if(term)params.set(searchParam,term);else params.delete(searchParam);
  }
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
    if(state.workspace)params.set(viewParam,'workspace');else params.delete(viewParam);
  }
  if(state.address!==undefined){
    if(state.address===admittedAddressId)params.set(addressParam,admittedAddressId);else params.delete(addressParam);
  }
  return base+(params.size?'?'+params.toString():'');
}
