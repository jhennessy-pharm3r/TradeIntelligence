import {ukHmrcRouteScope,isUkHmrcParam} from './uk-hmrc-trade-scope.ts';
import {historicalRouteScope,isHistoricalParam} from './stago-history/params.ts';
import {canadaImporterRouteScope,isCanadaImporterParam} from './ca-major-importer-scope.ts';
import {parseRoute,routeHref,type Route} from './model.ts';

const atlasPages=new Set<Route['page']>(['overview','organization','trade']);
const countryLabels=new Intl.DisplayNames(['en'],{type:'region',fallback:'none'});

export function atlasIsAvailable(page:Route['page']):boolean{
  return atlasPages.has(page);
}

function validCountry(code:string){
  return /^[A-Z]{2}$/.test(code)&&countryLabels.of(code)!==undefined?code:'';
}

export function dashboardGeography(hash:string):string{
  const route=parseRoute(hash);
  if(!atlasIsAvailable(route.page))return '';
  const parameters=new URLSearchParams(hash.split('?',2)[1]);
  const codes=parameters.getAll('geo');
  return codes.length===1?validCountry(codes[0]):'';
}

export function dashboardRouteHref(route:Route,geography:string):string{
  const href=routeHref(route);
  const scope=atlasIsAvailable(route.page)?validCountry(geography):'';
  return scope?href+(href.includes('?')?'&':'?')+'geo='+scope:href;
}

export function dashboardScopeHref(route:Route,currentHash:string):string{
  const href=dashboardRouteHref(route,dashboardGeography(currentHash));
  if(parseRoute(currentHash).page!==route.page)return href;
  const before=new URLSearchParams(currentHash.split('?',2)[1]);
  if(route.page==='trade'&&currentHash.indexOf('?')!==currentHash.lastIndexOf('?')){
    // The archive reader already parses the full query. Restore only its
    // known keys, so an evidence edit cannot wake other, unparsed controls.
    for(const key of Array.from(before.keys()))if(isHistoricalParam(key)||isCanadaImporterParam(key)||isUkHmrcParam(key))before.delete(key);
    for(const [key,value] of [...historicalRouteScope(currentHash),...canadaImporterRouteScope(currentHash),...ukHmrcRouteScope(currentHash)])before.append(key,value);
  }
  const [base,search]=href.split('?',2);
  const after=new URLSearchParams(search);
  const copiedHistoryParams=new Set<string>();
  for(const [key,value] of before){
    if(!key.startsWith('at-')||key.endsWith('-page'))continue;
    // A dashboard scope change must not erase conflicting historical filter values.
    if(isHistoricalParam(key)||(route.page==='trade'&&(isCanadaImporterParam(key)||isUkHmrcParam(key)))){
      if(!copiedHistoryParams.has(key)){after.delete(key);copiedHistoryParams.add(key);}
      after.append(key,value);
    }else after.set(key,value);
  }
  return base+(after.size?'?'+after.toString():'');
}
