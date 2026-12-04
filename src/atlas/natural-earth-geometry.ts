import type {FeatureCollection,MultiPolygon,Polygon} from 'geojson';
import packed from './natural-earth-geometry.packed.json' with {type:'json'};
import {unpackPath,type Position} from './natural-earth-path-codec.ts';

export type AtlasCountryGeometry=FeatureCollection<Polygon|MultiPolygon,{country:string|null}>;

let world:AtlasCountryGeometry|undefined;
export function getWorldGeometry():AtlasCountryGeometry{
  return world??={
    ...packed.world.data,
    type:'FeatureCollection',
    features:packed.world.data.features.map(feature=>{
      const {geometry}=feature;
      const decode=(path:string)=>unpackPath(path,packed.world.scale);
      return {...feature,type:'Feature',geometry:geometry.type==='Polygon'
        ? {...geometry,type:'Polygon',coordinates:(geometry.coordinates as string[]).map(decode)}
        : {...geometry,type:'MultiPolygon',coordinates:(geometry.coordinates as string[][]).map(polygon=>polygon.map(decode))}};
    }),
  };
}

type RegionalSnapshot=Record<keyof typeof packed.regional.data,[name:string,paths:Position[][]][]>;
let regional:RegionalSnapshot|undefined;
export function getRegionalGeometry():RegionalSnapshot{
  return regional??=Object.fromEntries(Object.entries(packed.regional.data).map(([kind,rows])=>[
    kind,rows.map(([name,paths])=>[name,(paths as string[]).map(path=>unpackPath(path,packed.regional.scale))]),
  ])) as RegionalSnapshot;
}
