import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL(path,import.meta.url));
const lane='../lanes/cim-public-country-boundary/';
const receipt=JSON.parse(read(lane+'receipt.json'));
const payload=read(lane+'country-boundaries.geojson');
const collection=JSON.parse(payload);
const fda=JSON.parse(read('../lanes/c-fda-identity/registration-identity-receipt.json'));
const area=ring=>ring.slice(1).reduce((s,q,i)=>s+ring[i][0]*q[1]-q[0]*ring[i][1],0);

test('four country boundary originals only, correct allowlisted filed-country keys',()=>{
  assert.deepEqual(Object.keys(collection).sort(),['features','type']);
  assert.equal(collection.type,'FeatureCollection');
  const codes=collection.features.map(f=>f.properties.countryCode);
  assert.deepEqual(codes,['DE','FR','IE','US']);
  const observed=Object.groupBy(fda.projection.rows,r=>r.country);
  assert.deepEqual(Object.fromEntries(codes.map(code=>[code,observed[code].length])),{DE:1,FR:2,IE:1,US:3});
  assert.deepEqual(fda.projection.unresolved_feis,['3002806856','3009022753']);
  for(const code of ['GF','GB','CA','','unassigned'])assert.ok(!codes.includes(code));
  for(const f of collection.features){
    assert.deepEqual(Object.keys(f).sort(),['geometry','properties','type']);
    assert.deepEqual(Object.keys(f.properties),['countryCode']);
    assert.equal(f.type,'Feature');
  }
  for(const suffix of ['cpg','dbf','prj','shp','shx']){
    const member='ne_110m_admin_0_countries.'+suffix;
    assert.deepEqual(receipt.sourceArchive.members[member],receipt.immutableSource.members[member]);
  }
});

test('valid deterministic bounded Polygon or MultiPolygon only, preserving all reviewed parts',()=>{
  assert.equal(payload.length,receipt.projectedGeoJson.bytes);
  assert.ok(payload.length<=24000);
  assert.equal(createHash('sha256').update(payload).digest('hex'),receipt.projectedGeoJson.sha256);
  for(const f of collection.features){
    const g=f.geometry,pin=receipt.reviewedFeatures[f.properties.countryCode];
    assert.equal(g.type,pin.geometryType);
    const parts=g.type==='Polygon'?[g.coordinates]:g.coordinates;
    assert.equal(parts.length,pin.parts);
    const points=parts.flat(2);
    assert.equal(points.length,pin.positions);
    assert.equal(parts.flat().length-parts.length,pin.holes);
    const byAxis=axis=>points.map(p=>p[axis]);
    assert.deepEqual([Math.min(...byAxis(0)),Math.min(...byAxis(1)),Math.max(...byAxis(0)),Math.max(...byAxis(1))],pin.bounds);
    for(const part of parts){
      for(const [i,ring] of part.entries()){
        assert.ok(ring.length>=4);
        assert.deepEqual(ring[0],ring.at(-1));
        assert.ok(i===0?area(ring)>0:area(ring)<0);
        for(const [lon,lat] of ring) assert.ok(Number.isFinite(lon)&&Math.abs(lon)<=180&&Number.isFinite(lat)&&Math.abs(lat)<=90);
      }
    }
  }
  const france=collection.features[1].geometry;
  assert.ok(france.coordinates.some(p=>p[0].every(([x,y])=>x< -50&&y<6)),
    'an original French Guiana part is not discarded or turned into a distinct join key');
});
