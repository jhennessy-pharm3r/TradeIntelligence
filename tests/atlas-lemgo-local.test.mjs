import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {eligibleLocalContext,localContext} from '../src/atlas/local-place-context.ts';
import {admittedAddressId} from '../src/atlas/mapped-address-atlas.ts';
import {atlasWorkspacePermalink,readLocalAtlasContext,writeLocalAtlasContext,writeAtlasLocation,writeAtlasWorkspace} from '../src/atlas/atlas-location.ts';

test('local settlement context is an exact small geometry projection, not evidence keys',()=>{
  const body=readFileSync('src/atlas/lemgo-settlements.runtime.json');
  assert.equal(createHash('sha256').update(body).digest('hex'),'b5b90c7942979b88299580f1257525c8db7629623e3cbf17039f5c9fa636f8b9');
  assert.equal(body.length,5756);
  assert.deepEqual(localContext.properties.map(row=>row.label),['Lemgo','Lieme','Leese','Hörstmar','Entrup','Voßheide']);
  for(const item of localContext.properties){
    assert.deepEqual(Object.keys(item),['label','polygons']);
    assert.ok(item.polygons.length);
    for(const rings of item.polygons)for(const ring of rings){
      assert.ok(ring.length>=4);
      assert.deepEqual(ring[0],ring.at(-1));
      assert.ok(ring.every(([lon,lat])=>lon>=8.82&&lon<=8.98&&lat>=52&&lat<=52.06));
    }
  }
});

test('scope guards suppress local basemap unless the admitted public point is visible',()=>{
  assert.equal(eligibleLocalContext('lemgo-town',true,admittedAddressId,'DE'),localContext);
  for (const state of [
    ['lemgo-town',false,admittedAddressId,'DE'], ['lemgo-town',true,admittedAddressId,'FR'],
    ['lemgo-town',true,'','DE'], ['lemgo-town',true,'3003943960','DE'], ['lemgo-atlas',true,admittedAddressId,'DE'],
  ])assert.equal(eligibleLocalContext(...state),undefined);
  const hash='#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address='+admittedAddressId;
  const active=writeLocalAtlasContext(hash,'lemgo-town');
  assert.equal(readLocalAtlasContext(active),'lemgo-town');
  assert.equal(readLocalAtlasContext(active+'&at-atlas-local=lemgo-town'),'');
  assert.equal(readLocalAtlasContext(writeAtlasLocation(active,'organization',{layer:'operating-site'})),'');
  assert.equal(readLocalAtlasContext(writeAtlasWorkspace(active,{address:''})),'');
  assert.equal(atlasWorkspacePermalink('https://example.test/TradeIntelligence/'+active,admittedAddressId),'https://example.test/TradeIntelligence/'+hash);
});
