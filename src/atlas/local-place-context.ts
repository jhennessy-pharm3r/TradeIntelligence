import lemgo from './lemgo-settlements.runtime.json' with {type:'json'};
import {admittedAddressId} from './mapped-address-atlas.ts';

export type LocalContextId='lemgo-town';
type LonLat=[number,number];
export type PlaceContext={label:string;polygons:LonLat[][][]};
export const localContext = {
  id:'lemgo-town' as const,
  name:'Lemgo area',
  source:'GeoBasis NRW',
  licence:'DL-DE Zero 2.0',
  fetched:'2026-12-02',
  properties:(lemgo as [string,LonLat[][][]][]).map(([label,polygons]):PlaceContext=>({label,polygons})),
};
export function eligibleLocalContext(id:string,workspace:boolean,point:string,country:string){
  return id===localContext.id&&workspace&&point===admittedAddressId&&(!country||country==='DE')?localContext:undefined;
}
