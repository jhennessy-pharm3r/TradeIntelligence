import {parseRoute,routeHref} from './model.ts';

const selector='refusalReport';
type Scope =
  | {view:'hidden'}
  | {view:'entry'|'open'|'unavailable';backHref:string;openHref:string};

export function deRefusalReportScope(hash:string):Scope{
  const [path,search]=hash.split('?',2);
  if(path!=='#/trade')return {view:'hidden'};
  const params=new URLSearchParams(search);
  const jurisdictions=params.getAll('country');
  // DE is the legacy reported-country selection, not U.S. FDA evidence jurisdiction.
  if(params.has('record')||jurisdictions.length>1||
     (jurisdictions.length&&jurisdictions[0]!==''&&jurisdictions[0]!=='US'))return {view:'hidden'};
  const backHref=routeHref(parseRoute(hash));
  const openHref=backHref+(backHref.includes('?')?'&':'?')+selector+'=DE';
  const values=params.getAll(selector);
  return {
    view:values.length===0?'entry':values.length===1&&values[0]==='DE'?'open':'unavailable',
    backHref,openHref,
  };
}
