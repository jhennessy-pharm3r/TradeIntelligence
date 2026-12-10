// Rebuild the deterministic runtime projection from the unchanged audited Natural Earth originals.
import {readFileSync,writeFileSync} from 'node:fs';
import {packPath} from '../src/atlas/natural-earth-path-codec.ts';

const read=name=>JSON.parse(readFileSync(new URL(`../src/atlas/${name}.json`,import.meta.url),'utf8'));
const world=read('world-boundaries');
const regional=read('natural-earth-regional.runtime');
const worldScale=1_000_000,regionalScale=1_000;
const worldPath=path=>packPath(path,worldScale);
const regionalPath=path=>packPath(path,regionalScale);
const packed={
  world:{scale:worldScale,data:{...world,features:world.features.map(feature=>{
    const geometry=feature.geometry;
    if(geometry.type!=='Polygon'&&geometry.type!=='MultiPolygon')throw new Error(`Unexpected world geometry: ${geometry.type}`);
    const coordinates=geometry.type==='Polygon'?geometry.coordinates.map(worldPath):geometry.coordinates.map(polygon=>polygon.map(worldPath));
    return {...feature,geometry:{...geometry,coordinates}};
  })}},
  regional:{scale:regionalScale,data:Object.fromEntries(Object.entries(regional).map(([kind,shapes])=>[
    kind,shapes.map(([name,paths])=>[name,paths.map(regionalPath)]),
  ]))},
};
const projection=new URL('../src/atlas/natural-earth-geometry.packed.json',import.meta.url);
const expected=JSON.stringify(packed)+'\n';
if(process.argv[2]==='--check'){
  if(readFileSync(projection,'utf8')!==expected)throw new Error('Packed Atlas geometry is stale; run node scripts/build-packed-atlas-geometry.mjs');
}else if(process.argv.length===2){
  writeFileSync(projection,expected);
}else{
  throw new Error('Expected no arguments or --check');
}
