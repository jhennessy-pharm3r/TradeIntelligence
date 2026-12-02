import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateRelease} from '../src/model.ts';
import {selectAtlasCohort} from '../src/atlas/geographic-atlas-model.ts';
import {admittedAddressId,mappedAddressAtlasRows} from '../src/atlas/mapped-address-atlas.ts';
import {readAtlasWorkspace,writeAtlasWorkspace,atlasEvidenceHref,atlasWorkspacePermalink} from '../src/atlas/atlas-location.ts';
import {visibleContextLabels} from '../src/atlas/context-labels.ts';

const releaseBytes=readFileSync('public/data/release.json');
const release=validateRelease(JSON.parse(releaseBytes));
const fileHash=createHash('sha256').update(releaseBytes).digest('hex');
const base={page:'overview',record:'',q:'',jurisdiction:''};

test('only the exact original source witness admits an administrative display point',()=>{
  const rows=mappedAddressAtlasRows(base,fileHash).filter(r=>r.country==='DE');
  assert.equal(rows.length,1);
  const row=rows[0];
  assert.equal(row.id,admittedAddressId);
  assert.equal(row.country,'DE');
  assert.equal(row.label,'Lehbrinksweg 59, Lemgo');
  assert.deepEqual([row.point.longitude,row.point.latitude],[8.83732,52.03232]);
  assert.match(row.role,/not an operating site/);
  assert.match(row.limit,/Measured positional accuracy, occupancy, operations, site extent and hazard are unknown/);
  assert.match(row.href,/country=US&record=fda-facility-3003943960$/);
  for(const r of [{...base,jurisdiction:'DE'},{...base,q:'3001573851'},{...base,q:'2245451'}])
    assert.deepEqual(mappedAddressAtlasRows(r,fileHash).filter(r=>r.country==='DE'),[]);
  assert.deepEqual(mappedAddressAtlasRows(base,'0'.repeat(64)),[]);
  const atlas=selectAtlasCohort(release,base,'FR',fileHash);
  assert.ok(atlas.find(l=>l.id==='mapped-business-address').inCountry.every(r=>r.country==='FR'));
  for(const layer of atlas.filter(l=>l.id!=='mapped-business-address'))assert.ok(layer.rows.every(r=>!r.point));
  assert.equal(atlas.find(l=>l.id==='filed-address').rows.length,9);
  for(const k of ['external-partner','operating-site','company-trade','hazard'])
    assert.equal(atlas.find(l=>l.id===k).state,'not-assessed');
});

test('workspace and verified point selector preserve independent filters and reject bogus IDs',()=>{
  const hash='#/overview?q=Lemgo&country=US&geo=DE&at-atlas-layer=mapped-business-address';
  const next=writeAtlasWorkspace(hash,{workspace:true,address:admittedAddressId});
  assert.deepEqual(readAtlasWorkspace(next),{workspace:true,address:admittedAddressId});
  assert.deepEqual(readAtlasWorkspace(next+'&at-atlas-view=workspace'),{workspace:false,address:admittedAddressId});
  assert.deepEqual(readAtlasWorkspace('#/trade?at-atlas-view=public&at-atlas-address=weak-link'),{workspace:false,address:''});
  assert.equal(writeAtlasWorkspace(next,{workspace:false,address:''}),hash);
  assert.match(atlasEvidenceHref('#/organization?q=Lemgo&country=US&record='+admittedAddressId,'DE',next,'mapped-business-address'),
    /geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address=fda-facility-3003943960$/);
});

test('neutral place labels pin the bounded public-domain output and are never evidence points',()=>{
  const bytes=readFileSync('src/atlas/natural-earth-labels.runtime.json');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'8912bc5ab3ed77193b9092071de27274e5164d4d17fdf6ebd7d77fed61f1fd04');
  const d=JSON.parse(bytes);
  assert.equal(d.countries.length,177);assert.equal(d.places.length,320);
  assert.ok(d.countries.some(x=>x[0]==='Germany'));
  assert.ok(d.places.some(x=>x[0]==='Berlin'));
  assert.ok(!d.places.some(x=>x[0].includes('Lehbrinksweg')));
  const c=visibleContextLabels(0,420,250,(_,lon)=>({x:205+lon/5,y:110}));
  assert.equal(c.length,1);assert.equal(c[0].kind,'country');
  assert.deepEqual(visibleContextLabels(2,320,240,()=>({x:-200,y:-200})),[]);
});

test('public workspace permalinks reconstruct the allowlist rather than copying an analyst URL',()=>{
  const full='https://user:password@example.test/TradeIntelligence/?authorization=OUTER-DUMMY#/organization?q=GLOBAL-DUMMY&country=US&record=arbitrary-id&geo=DE&at-atlas-view=workspace&at-atlas-layer=mapped-business-address&at-atlas-search=ATLAS-DUMMY&at-register-search=TABLE-DUMMY&at-atlas-address='+admittedAddressId;
  const scrubbed='https://example.test/TradeIntelligence/#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';
  assert.equal(atlasWorkspacePermalink(full,''),scrubbed);
  assert.equal(atlasWorkspacePermalink(full,admittedAddressId),scrubbed+'&at-atlas-address='+admittedAddressId);
  assert.equal(atlasWorkspacePermalink(full.replace('geo=DE','geo=DE&geo=FR').replace('at-atlas-address='+admittedAddressId,'at-atlas-address=unknown-id'),admittedAddressId),
    'https://example.test/TradeIntelligence/#/organization?at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
  assert.equal(atlasWorkspacePermalink(full.replace('geo=DE','geo=FR'),admittedAddressId),
    'https://example.test/TradeIntelligence/#/organization?geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
  assert.equal(atlasWorkspacePermalink(full.replace('mapped-business-address','hazard'),admittedAddressId),
    'https://example.test/TradeIntelligence/#/organization?geo=DE&at-atlas-layer=hazard&at-atlas-view=workspace');
  assert.equal(atlasWorkspacePermalink(full.replace('#/organization','#/products'),''),'');
  assert.equal(atlasWorkspacePermalink(full.replace('at-atlas-view=workspace','at-atlas-view=workspace&at-atlas-view=workspace'),''),'');
  assert.equal(atlasWorkspacePermalink('not-a-URL',''),'');
});
