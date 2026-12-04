import {getRegionalGeometry} from './natural-earth-geometry.ts';
import type {Position} from './natural-earth-path-codec.ts';

export const regionalContextZoom=4;
export const regionalContextKinds=['region','river','lake'] as const;
export type RegionalContextKind=typeof regionalContextKinds[number];
export type ContextExtent={west:number;east:number;south:number;north:number};
type Shape={kind:RegionalContextKind;name:string;paths:Position[][];extent:ContextExtent};
const budgets={region:96, river:48, lake:32};

export function intersects(a:ContextExtent,b:ContextExtent){
  return a.west<=b.east&&a.east>=b.west&&a.south<=b.north&&a.north>=b.south;
}

let shapes:Record<RegionalContextKind,Shape[]>|undefined;
function regionalShapes(){
  const snapshot=getRegionalGeometry();
  return Object.fromEntries(regionalContextKinds.map(kind=>[
    kind,snapshot[kind].map(([name,paths]):Shape=>{
      const extent={west:180,east:-180,south:90,north:-90};
      for(const line of paths)for(const [lon,lat] of line){
        extent.west=Math.min(extent.west,lon);extent.east=Math.max(extent.east,lon);
        extent.south=Math.min(extent.south,lat);extent.north=Math.max(extent.north,lat);
      }
      return {kind,name,paths,extent};
    }),
  ])) as Record<RegionalContextKind,Shape[]>;
}

// Reference-only: no evidence key, callbacks, or route/selection effect.
export function regionalContextInView(zoom:number,extent:ContextExtent):Shape[]{
  if(zoom<regionalContextZoom)return [];
  const decoded=shapes??=regionalShapes();
  return regionalContextKinds.flatMap(kind=>decoded[kind].filter(shape=>intersects(extent,shape.extent)).slice(0,budgets[kind]));
}
