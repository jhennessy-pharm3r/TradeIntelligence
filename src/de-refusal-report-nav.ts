import {parseRoute,routeHref} from './model.ts';

const selector='refusalReport';
const periodSelector='refusalPeriod';
export type DeRefusalPeriod = '2014-2018'|'2019-2023';
type Paths = {backHref:string;openHref:string;earlierHref:string};
type Scope =
  | {view:'hidden'}
  | ({view:'entry'|'unavailable'}&Paths)
  | ({view:'open';period:DeRefusalPeriod}&Paths);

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
  const paths={backHref,openHref,earlierHref:openHref+'&'+periodSelector+'=2014-2018'};
  const values=params.getAll(selector);
  const periods=params.getAll(periodSelector);
  if(values.length===0&&periods.length===0)return {view:'entry',...paths};
  if(values.length!==1||values[0]!=='DE'||periods.length>1||
     (periods.length===1&&periods[0]!=='2014-2018'))return {view:'unavailable',...paths};
  // The original route with no period parameter remains the 2019–2023 link.
  return {view:'open',period:periods.length?'2014-2018':'2019-2023',...paths};
}
