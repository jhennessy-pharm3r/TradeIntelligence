export const historicalDimensions=['fei','origin','code','disposition'] as const;
export const historicalFields=['year','month',...historicalDimensions] as const;
export const unsupportedHistoricalFilter='unlisted';

const prefix='at-stago-history-';
export const historicalParam=(field:typeof historicalFields[number])=>prefix+field;
const knownParams=new Set(historicalFields.map(historicalParam));
export const isHistoricalParam=(name:string)=>knownParams.has(name);

/** Inside-app carry keeps the query after the first hash delimiter intact. */
export function hashRouteCarryParams(hash:string){
 const delimiter=hash.indexOf('?');
 return new URLSearchParams(delimiter<0?'':hash.slice(delimiter));
}

export function historicalRouteScope(hash:string){
 return new URLSearchParams([...hashRouteCarryParams(hash)].filter(([name])=>isHistoricalParam(name)));
}

/** Reject distinct values instead of silently choosing the first. Identical repeats have the same meaning. */
export function readHistoricalParam(p:URLSearchParams,field:typeof historicalFields[number],valid:(v:string)=>boolean){
 const values=[...new Set(p.getAll(historicalParam(field)))],v=values[0]??'';
 return values.length>1||(v&&!valid(v))?unsupportedHistoricalFilter:v;
}
