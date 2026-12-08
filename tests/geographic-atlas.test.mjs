import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateRelease} from '../src/model.ts';
import {readAtlasLocation,writeAtlasLocation,atlasEvidenceHref} from '../src/atlas/atlas-location.ts';
import {selectAtlasCohort,defaultAtlasLayer} from '../src/atlas/geographic-atlas-model.ts';

const release=validateRelease(JSON.parse(readFileSync('public/data/release.json','utf8')));
const baseline={page:'overview',q:'',jurisdiction:'',record:''};
const atlas=(opts={},country='')=>Object.fromEntries(selectAtlasCohort(release,{...baseline,...opts},country).map(x=>[x.id,x]));

test('atlas geometry pins all neutral context and exactly nine supported country highlights',()=>{
  const bytes=readFileSync('src/atlas/world-boundaries.json');
  const data=JSON.parse(bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'2b03c9e10688b8223c57b09c91c79efd056d17f73f501480acb40c8d14dbf459');
  assert.equal(data.features.length,177);
  assert.deepEqual(data.features.map(x=>x.properties.country).filter(Boolean).sort(),['BR','CA','DE','FR','IE','IT','SA','TW','US']);
  assert.ok(data.features.every(f=>['Polygon','MultiPolygon'].includes(f.geometry.type)));
});

test('the FDA address layer keeps seven country observations and two unassigned FEIs distinct from jurisdiction',()=>{
  const snapshot=atlas();
  assert.equal(snapshot['filed-address'].rows.length,9);
  assert.equal(snapshot['filed-address'].rows.filter(row=>row.country===null).length,2);
  assert.deepEqual(atlas({},'DE')['filed-address'].inCountry.map(x=>x.id),['fda-facility-3003943960']);
  assert.match(atlas({},'DE')['filed-address'].inCountry[0].href,/country=US&record=fda-facility-3003943960$/);
  assert.equal(atlas({jurisdiction:'DE'})['filed-address'].state,'outside-filter');
  assert.equal(atlas({jurisdiction:'US'},'DE')['filed-address'].inCountry.length,1);
  assert.equal(atlas({q:'Lemgo'})['filed-address'].rows.length,1);
  assert.equal(atlas({q:'unrelated test text'})['filed-address'].rows.length,0);
});

test('registration cohort counts retain their original units and filters, not a worldwide product count',()=>{
  const rows=atlas()['market-register'].rows;
  assert.deepEqual(rows.map(row=>[row.country,row.measure.matching]),[['CA',12],['BR',12],['IT',10],['TW',6]]);
  assert.equal(rows.filter(row=>row.country==='CA')[0].measure.unit,'licence–device records');
  assert.equal(rows.filter(row=>row.country==='TW')[0].measure.unit,'licence IDs');
  const ca=atlas({q:'812253'},'CA')['market-register'].inCountry;
  assert.equal(ca.length,1);
  assert.ok(ca[0].measure.matching<ca[0].measure.reviewed);
  assert.match(ca[0].href,/q=812253&country=CA$/);
  assert.equal(atlas({jurisdiction:'SA'})['reported-market-role'].rows.length,2);
});

test('trade jurisdictions and national aggregate sources never populate shipment/site/hazard layers',()=>{
  const snapshot=atlas({page:'trade'});
  assert.equal(defaultAtlasLayer('trade'),'refusal-jurisdiction');
  assert.equal(snapshot['refusal-jurisdiction'].rows.length,2);
  assert.ok(snapshot['refusal-jurisdiction'].rows.every(row=>row.country==='US'&&row.role.includes('jurisdiction')));
  assert.equal(atlas({page:'trade'},'IE')['refusal-jurisdiction'].inCountry.length,0);
  assert.equal(snapshot['national-context'],undefined);
  assert.equal(atlas({page:'trade',q:'Tcoag'})['national-context'],undefined);
  for(const key of ['operating-site','company-trade','upstream-reported','hazard']){
    assert.equal(snapshot[key].state,'not-assessed');assert.deepEqual(snapshot[key].inCountry,[]);
  }
  assert.deepEqual(selectAtlasCohort(release,{...baseline,record:'stago-lemgo-site'},'DE'),[]);
});

test('atlas location preserves native evidence URLs and validates only its own optional keys',()=>{
  const origin='#/overview?q=Lemgo&country=US&geo=DE';
  const updated=writeAtlasLocation(origin,'overview',{layer:'refusal-jurisdiction',search:'  Tcoag  '});
  assert.deepEqual(readAtlasLocation(updated,'overview'),{layer:'refusal-jurisdiction',search:'Tcoag'});
  assert.match(updated,/q=Lemgo&country=US&geo=DE&at-atlas-layer=refusal-jurisdiction&at-atlas-search=Tcoag$/);
  assert.match(atlasEvidenceHref('#/trade?country=US&record=example','DE',updated),
    /country=US&record=example&geo=DE&at-atlas-layer=refusal-jurisdiction&at-atlas-search=Tcoag$/);
  assert.equal(atlasEvidenceHref('#/products?country=TW','DE',updated),'#/products?country=TW');
  assert.equal(atlasEvidenceHref('#/organization?q=Lemgo&country=US&record=example','',origin,'filed-address'),
    '#/organization?q=Lemgo&country=US&record=example&at-atlas-layer=filed-address');
  assert.deepEqual(readAtlasLocation('#/trade?at-atlas-layer=unsupported&at-atlas-search='+'x'.repeat(192),'trade'),
    {layer:'refusal-jurisdiction',search:'x'.repeat(160)});
  assert.equal(writeAtlasLocation(updated,'overview',{layer:'filed-address',search:' '}),origin);
});

test('the exact Tcoag registration search reaches the new Brazil cohort without adding a route or site',()=>{
  const v=atlas({q:'81457600059',jurisdiction:'BR'},'BR');
  const [row]=v['market-register'].inCountry;
  assert.equal(v['market-register'].inCountry.length,1);
  assert.equal(row.measure.reviewed,12);
  assert.equal(row.measure.matching,1);
  assert.equal(row.href,'#/products?q=81457600059&country=BR');
  assert.equal(row.date,'2026-12-08');
  assert.equal(row.point,undefined);
  assert.equal(v['company-trade'].state,'not-assessed');
});
