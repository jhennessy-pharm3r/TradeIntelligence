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
  const [base,search]=href.split('?',2);
  const after=new URLSearchParams(search);
  const copiedHistoryDates=new Set<string>();
  for(const [key,value] of before){
    if(!key.startsWith('at-')||key.endsWith('-page'))continue;
    // The history reader rejects conflicting dates. Keep the duplicates so an
    // unrelated evidence filter cannot turn an invalid period into all dates.
    if(key==='at-stago-history-year'||key==='at-stago-history-month'){
      if(!copiedHistoryDates.has(key)){after.delete(key);copiedHistoryDates.add(key);}
      after.append(key,value);
    }else after.set(key,value);
  }
  return base+(after.size?'?'+after.toString():'');
}
