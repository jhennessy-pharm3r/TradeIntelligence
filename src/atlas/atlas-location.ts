import {parseRoute,routeHref,type Route} from '../model.ts';
import {atlasIsAvailable,dashboardGeography,dashboardRouteHref} from '../dashboard-route.ts';
import {localContext,type LocalContextId} from './local-place-context.ts';
import {admittedAddressId,allowedMappedAddress,mappedAddressCountry} from './mapped-address-atlas.ts';
import {frenchFeiPointId,frenchSirenePointId} from './fr-ban-address-atlas.ts';
import {atlasLayerIds,defaultAtlasLayer,type AtlasLayerId} from './geographic-atlas-model.ts';

const localContextParam='at-atlas-local';
const exactSirene='30515140900136';
const sireneParam='at-atlas-sirene';
const basemapParam='at-atlas-basemap';
const filingContextParam='at-atlas-filing-context';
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
    if(state.layer!=='refusal-jurisdiction')params.delete(filingContextParam);
    if(state.layer===defaultAtlasLayer(page))params.delete(layerParam);else params.set(layerParam,state.layer);
  }
  if(state.search!==undefined){
    const term=searchValue(state.search);
    if(term)params.set(searchParam,term);else params.delete(searchParam);
  }
  return base+(params.size?'?'+params.toString():'');
}

/** Preserve every existing filter byte; this mode never repairs an ambiguous Trade fragment. */
function atlasFilingContextScope(hash:string){
  const delimiter=hash.indexOf('?');
  const page=delimiter===-1?hash:hash.slice(0,delimiter);
  const query=delimiter===-1?'':hash.slice(delimiter+1);
  if(page!=='#/trade'||query.includes('?'))return;
  const fields=query?query.split('&'):[];
  const unique=new Set<string>();
  let mode=-1;
  for(let i=0;i<fields.length;i++){
    const field=fields[i], equals=field.indexOf('=');
    if(equals<1)return;
    let key:string,value:string;
    try{
      key=decodeURIComponent(field.slice(0,equals).replace(/\+/g,' '));
      value=decodeURIComponent(field.slice(equals+1).replace(/\+/g,' '));
    }catch{return;}
    if(unique.has(key))return;
    unique.add(key);
    if(key===layerParam&&value!=='refusal-jurisdiction')return;
    if((key==='country'||key==='geo')&&!/^[A-Z]{2}$/.test(value))return;
    if(key===filingContextParam){
      if(field!==filingContextParam+'=reported-origin')return;
      mode=i;
    }
  }
  return {page,fields,mode};
}

export function canReviewAtlasFilingContext(hash:string){
  return !!atlasFilingContextScope(hash);
}

export function readAtlasFilingContext(hash:string){
  const scope=atlasFilingContextScope(hash);
  return !!scope&&scope.mode!==-1;
}

export function writeAtlasFilingContext(hash:string,enabled:boolean){
  const scope=atlasFilingContextScope(hash);
  if(!scope||enabled===(scope.mode!==-1))return hash;
  const fields=enabled?[...scope.fields,filingContextParam+'=reported-origin']:scope.fields.filter((_,i)=>i!==scope.mode);
  return scope.page+(fields.length?'?'+fields.join('&'):'');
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

export function isAtlasSireneWitness(hash:string){
  const route=parseRoute(hash);
  const p=new URLSearchParams(parse(hash)[1]);
  const values=p.getAll(sireneParam);
  return route.page==='organization'&&route.record===''&&route.jurisdiction==='FR'&&route.q===exactSirene&&
    values.length===1&&values[0]===exactSirene&&
    p.getAll('q').length===1&&p.getAll('country').length===1&&Array.from(p.keys()).every(k=>k==='q'||k==='country'||k===sireneParam);
}

export function atlasEvidenceHref(href:string,country:string,atlasHash:string,activeLayer?:AtlasLayerId){
  const [route,query]=parse(href);
  if(route!=='#/organization'&&route!=='#/trade')return href;
  const params=new URLSearchParams(query);
  if(activeLayer==='mapped-business-address'&&route==='#/organization'&&!params.has('record')&&
     params.get('country')==='FR'&&params.get('q')===exactSirene){
    // Fixed reviewed supporting scope. No analyst search, workspace toggle,
    // or unrelated Atlas params cross over; this is not a canonical detail.
    return '#/organization?q='+exactSirene+'&country=FR&'+sireneParam+'='+exactSirene;
  }
  if(activeLayer==='mapped-business-address'&&route==='#/organization'&&params.get('country')==='US'&&
     params.get('record')===frenchFeiPointId){
    const kept=new URLSearchParams({country:'US',record:frenchFeiPointId,geo:'FR',[layerParam]:'mapped-business-address'});
    const view=readAtlasWorkspace(atlasHash);
    if(view.workspace)kept.set(viewParam,'workspace');
    if(!readAtlasRegional(atlasHash))kept.set(basemapParam,'outline');
    if(view.address===frenchFeiPointId)kept.set(addressParam,frenchFeiPointId);
    return route+'?'+kept.toString();
  }
  if(/^[A-Z]{2}$/.test(country))params.set('geo',country);
  const source=new URLSearchParams(parse(atlasHash)[1]);
  // A drill from a named Atlas layer retains that explicit provenance, even
  // when the Atlas list URL uses its implicit default. Canonical hrefs remain
  // distinguishable from the same record opened by the map's evidence table.
  const requested=activeLayer??source.get(layerParam);
  if(atlasLayerIds.some(key=>key===requested))params.set(layerParam,requested!);
  if(route==='#/trade'&&requested==='refusal-jurisdiction'&&readAtlasFilingContext(atlasHash))params.set(filingContextParam,'reported-origin');
  const search=searchValue(source.get(searchParam)??'');
  if(search)params.set(searchParam,search);
  const scope=readAtlasWorkspace(atlasHash);
  if(scope.workspace)params.set(viewParam,'workspace');
  if(!readAtlasRegional(atlasHash))params.set(basemapParam,'outline');
  if(activeLayer==='mapped-business-address'&&scope.address&&params.get('record')===scope.address)params.set(addressParam,scope.address);
  return route+(params.size?'?'+params.toString():'');
}

export function atlasFrenchSourceId(hash:string){
  if(isAtlasSireneWitness(hash))return frenchSirenePointId;
  const p=new URLSearchParams(parse(hash)[1]);
  const required={record:frenchFeiPointId,country:'US',geo:'FR',[layerParam]:'mapped-business-address'};
  const optional={[viewParam]:'workspace',[basemapParam]:'outline',[addressParam]:frenchFeiPointId};
  const route=parseRoute(hash);
  if(route.page!=='organization'||route.q||
     Object.entries(required).some(([k,v])=>p.getAll(k).length!==1||p.get(k)!==v)||
     Array.from(p.keys()).some(k=>!Object.hasOwn(required,k)&&
       (!Object.hasOwn(optional,k)||p.getAll(k).length!==1||p.get(k)!==optional[k as keyof typeof optional])))return '';
  return frenchFeiPointId;
}

/** A copyable href of a fixed France source; never inherit the outer URL query. */
export function atlasFrenchSourceUrl(base:string,hash:string){
  if(!atlasFrenchSourceId(hash))return '';
  let url:URL;try{url=new URL(base);}catch{return '';}
  if(url.protocol!=='https:'&&url.protocol!=='http:')return '';
  url.search='';url.username='';url.password='';url.hash=hash;
  return url.href;
}

const franceOpenerKey='tradeAtlasFrenchSourceOpener';
const franceTargetKey='tradeAtlasFrenchSourceTarget';
type FranceSourceTicket={id:string;entry:string;target:string};
const sameTicket=(a:FranceSourceTicket|undefined,b:FranceSourceTicket|undefined)=>
  !!a&&!!b&&a.id===b.id&&a.entry===b.entry&&a.target===b.target;
let returningFrenchSource:FranceSourceTicket|undefined;

/** Only the two explicit public-source clicks need same-document URL cleanup. */
export function openAtlasFrenchSource(target:string){
  const before=new URL(window.location.href),after=new URL(target);
  const id=atlasFrenchSourceId(after.hash);
  if(!id||after.origin!==before.origin||after.pathname!==before.pathname||after.search||after.username||after.password)return false;
  const ticket={id,entry:crypto.randomUUID?.()??Date.now().toString(36),target:after.hash};
  try {
    history.replaceState({...history.state,[franceOpenerKey]:ticket},'');
    history.pushState({[franceTargetKey]:ticket},'',after.href);
  } catch {return false;}
  // pushState retains the loaded document but does not emit hashchange on
  // entry. Notify the existing app routing; actual Back/Forward remain native.
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:before.href,newURL:after.href}));
  return true;
}

const notifyScopePop=(before:URL)=>{
  const after=new URL(location.href);
  if(before.origin===after.origin&&before.pathname===after.pathname&&before.search!==after.search&&before.hash!==after.hash)
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:before.href,newURL:after.href}));
};

export function trackAtlasFrenchOrigin(){
  const origin=history.state?.[franceOpenerKey] as FranceSourceTicket|undefined;
  if(!origin||!location.search)return;
  const entered=new URL(location.href);
  const bridge=()=>{
    const target=history.state?.[franceTargetKey] as FranceSourceTicket|undefined;
    if(sameTicket(origin,target)&&location.hash===origin.target)notifyScopePop(entered);
  };
  window.addEventListener('popstate',bridge);
  return ()=>window.removeEventListener('popstate',bridge);
}

export function trackAtlasFrenchSource(id:string){
  const ticket=history.state?.[franceTargetKey] as FranceSourceTicket|undefined;
  if(!ticket||ticket.id!==id||atlasFrenchSourceId(location.hash)!==id||ticket.target!==location.hash)return;
  const entered=new URL(location.href);
  const bridge=()=>{
    const origin=history.state?.[franceOpenerKey] as FranceSourceTicket|undefined;
    if(sameTicket(ticket,origin)&&location.hash!==ticket.target)notifyScopePop(entered);
  };
  window.addEventListener('popstate',bridge);
  return ()=>{
    window.removeEventListener('popstate',bridge);
    const origin=history.state?.[franceOpenerKey] as FranceSourceTicket|undefined;
    if(sameTicket(ticket,origin)&&location.hash!==ticket.target)returningFrenchSource=ticket;
  };
}

export function takeAtlasFrenchSourceReturn(){
  const ticket=history.state?.[franceOpenerKey] as FranceSourceTicket|undefined;
  if(!sameTicket(returningFrenchSource,ticket))return;
  returningFrenchSource=undefined;
  return ticket;
}

export function readAtlasWorkspace(hash:string){
  const params=new URLSearchParams(parse(hash)[1]);
  return {workspace:params.getAll(viewParam).length===1&&params.get(viewParam)==='workspace',
    address:params.getAll(addressParam).length===1&&params.get(addressParam)!==null?allowedMappedAddress(params.get(addressParam)!):''};
}

export function writeAtlasWorkspace(hash:string,state:Partial<{workspace:boolean;address:string}>){
  const [base,query]=parse(hash);
  const params=new URLSearchParams(query);
  if(state.workspace!==undefined){
    if(state.workspace)params.set(viewParam,'workspace');else {params.delete(viewParam);params.delete(localContextParam);}
  }
  if(state.address!==undefined){
    if(allowedMappedAddress(state.address))params.set(addressParam,state.address);else params.delete(addressParam);
    if(state.address!==admittedAddressId)params.delete(localContextParam);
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
  const address=layer==='mapped-business-address'&&scope.address&&(!geography||geography===mappedAddressCountry(scope.address))&&
    scope.address===visibleSelectedAddress?scope.address:'';
  const base=geography?dashboardRouteHref(route,geography):routeHref(route);
  url.hash=writeAtlasRegional(writeAtlasWorkspace(writeAtlasLocation(base,page,{layer}),{workspace:true,address}),readAtlasRegional(url.hash));
  url.search='';url.username='';url.password='';
  return url.href;
}
