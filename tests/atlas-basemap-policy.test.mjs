import test from 'node:test';
import assert from 'node:assert/strict';
import {allowedBasemapRequest,ownerBasemap,OPENFREEMAP_STYLE} from '../src/atlas/basemap-policy.ts';
test('public basemap allows only HTTPS provider with no credentials, query or fragment',()=>{
  assert.equal(allowedBasemapRequest(OPENFREEMAP_STYLE),OPENFREEMAP_STYLE);
  for(const url of ['https://evil.example/tiles','http://tiles.openfreemap.org/styles/positron','https://tiles.openfreemap.org/styles/positron?q=material','https://tiles.openfreemap.org/tiles#id','https://user@tiles.openfreemap.org/styles/positron','pmtiles://https://evil.example/world.pmtiles','data:application/json,{}'])
    assert.throws(()=>allowedBasemapRequest(url));
});
test('owner-hosted PMTiles uses an explicit same-origin pinned map directory',()=>{
  const base='https://jhennessy-pharm3r.github.io/TradeIntelligence/';
  const cfg=ownerBasemap(base,'maps/style-v1.json','maps/world-v1.pmtiles');
  assert.ok(cfg);assert.equal(allowedBasemapRequest(cfg.style,cfg),cfg.style);
  assert.equal(allowedBasemapRequest('pmtiles://'+cfg.archive,cfg),'pmtiles://'+cfg.archive);
  assert.equal(allowedBasemapRequest('pmtiles://'+cfg.archive+'/1/2/3',cfg),'pmtiles://'+cfg.archive+'/1/2/3');
  for(const x of ['https://evil.example/style.json','maps/../other.json','maps/style.json?material=X'])assert.throws(()=>ownerBasemap(base,x,'maps/world.pmtiles'));
  assert.throws(()=>allowedBasemapRequest(OPENFREEMAP_STYLE,cfg));
  assert.throws(()=>allowedBasemapRequest('pmtiles://'+cfg.directory+'other.pmtiles',cfg));
});
