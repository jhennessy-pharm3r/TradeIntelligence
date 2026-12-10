import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import world from '../src/atlas/world-boundaries.json' with {type:'json'};
import regional from '../src/atlas/natural-earth-regional.runtime.json' with {type:'json'};
import {packPath,unpackPath} from '../src/atlas/natural-earth-path-codec.ts';

test('the checked-in runtime projection is regenerated exactly from the audited originals',()=>{
  execFileSync(process.execPath,[new URL('../scripts/build-packed-atlas-geometry.mjs',import.meta.url).pathname,'--check']);
});

test('both full decoded objects exactly match the audited originals; decode only once on first eligible use',async()=>{
  const originalAtob=globalThis.atob;
  let decoded=0;
  globalThis.atob=encoded=>{decoded++;return originalAtob(encoded);};
  try{
    const {getWorldGeometry,getRegionalGeometry}=await import('../src/atlas/natural-earth-geometry.ts');
    const {regionalContextInView}=await import('../src/atlas/regional-context.ts');
    const germany={west:5,east:15,south:47,north:56};
    assert.equal(decoded,0);
    assert.deepEqual(regionalContextInView(3.75,germany),[]);
    assert.equal(decoded,0);

    assert.deepStrictEqual(getWorldGeometry(),world);
    const worldPaths=world.features.reduce((total,{geometry})=>total+
      (geometry.type==='Polygon'?geometry.coordinates.length:geometry.coordinates.flat().length),0);
    assert.equal(decoded,worldPaths);
    assert.strictEqual(getWorldGeometry(),getWorldGeometry());
    assert.equal(decoded,worldPaths);

    assert.ok(regionalContextInView(4,germany).some(s=>s.name==='Rhine'));
    assert.deepStrictEqual(getRegionalGeometry(),regional);
    const regionalPaths=Object.values(regional).flat().reduce((total,[,paths])=>total+paths.length,0);
    assert.equal(decoded,worldPaths+regionalPaths);
    assert.strictEqual(getRegionalGeometry(),getRegionalGeometry());
    assert.deepStrictEqual(regionalContextInView(4,germany),regionalContextInView(4,germany));
    assert.equal(decoded,worldPaths+regionalPaths);
  }finally{
    globalThis.atob=originalAtob;
  }
});

test('path codec keeps signs, decimal places, repeated positions and safe large deltas exactly',()=>{
  const path=[[0,0],[179.999999,-89.000001],[-180,90],[-179.999999,89.999999],[-180,90],[-180,90]];
  assert.deepStrictEqual(unpackPath(packPath(path,1_000_000),1_000_000),path);
  const limits=[[-(2**52),2**52-1],[0,0]];
  // The extreme ordinals are valid in independent paths; the positive delta from -2^52 to zero is not.
  assert.deepStrictEqual(unpackPath(packPath(limits.slice(0,1),1),1),limits.slice(0,1));
  assert.throws(()=>packPath(limits,1),/safe integer/);
  for(const invalid of [0.0000001,NaN,Infinity,-0,Number.MAX_SAFE_INTEGER]){
    assert.throws(()=>packPath([[invalid,0]],1_000_000),/round-trip/);
  }
  assert.throws(()=>packPath([[1,2,3]],1),/two-ordinate/);
  assert.throws(()=>packPath([[0,0]],0),/scale/);
});

test('path decoder rejects malformed boundary encodings rather than rounding or accepting partial positions',()=>{
  for(const invalid of ['?','AAA','AA==\n','AB==','AAB=']){
    assert.throws(()=>unpackPath(invalid,1),/base64/);
  }
  assert.throws(()=>unpackPath(btoa('\x80'),1),/Incomplete/);
  assert.throws(()=>unpackPath(btoa('\x00'),1),/Incomplete/);
  assert.throws(()=>unpackPath(btoa('\x80\x00'),1),/Non-canonical/);
  assert.throws(()=>unpackPath(btoa('\x80'.repeat(8)+'\x01'),1),/maximum length/);
  assert.throws(()=>unpackPath(btoa('\x80'.repeat(7)+'\x10'),1),/safe integer/);
  const segment=atob(packPath([[2**52-1,0]],1));
  assert.throws(()=>unpackPath(btoa(segment.repeat(3)),1),/Decoded coordinate/);
  assert.throws(()=>unpackPath('',Infinity),/scale/);
});
