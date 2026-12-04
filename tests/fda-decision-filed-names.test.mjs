import assert from 'node:assert/strict';
import test from 'node:test';
import reviewed from '../docs/audits/ordinary-fda-filing-decision-links.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
import {directoryFilingName} from '../src/stago-listing-directory-bridge.ts';
import {decisionFiledNameReferences,filedApplicationHref} from '../src/fda-filed-application-reference.ts';
import {parseRoute} from '../src/model.ts';

test('seven canonical decisions lead to all and only 20 independently reviewed filed name occurrences',()=>{
  const visited=new Set();
  let decisions=0;
  for(const claim of release.claims){
    if(!claim.decisionScope)continue;
    const source=release.sources.find(e=>e.id===claim.sourceId);
    const route={page:'products',record:claim.id,jurisdiction:'US',q:''};
    const result=decisionFiledNameReferences(route,claim,source);
    const rows=reviewed.rows.filter(row=>row.decision?.existingClaimId===claim.id);
    if(!rows.length){assert.equal(result,undefined);continue;}
    decisions++;
    assert.equal(result.packagedOn,'2026-11-30');
    assert.deepEqual(result.names.map(row=>[row.listingId,row.nameId]),rows.map(row=>[row.registrationListingId,row.proprietaryNameId]));
    for(const item of result.names){
      assert.ok(item.label);
      assert.equal(visited.has(item.hash),false);
      visited.add(item.hash);
      const destination=parseRoute(item.hash);
      assert.equal(destination.page,'organization');
      assert.equal(destination.jurisdiction,'US');
      assert.equal(destination.q,'');
      assert.match(destination.record,/^fda-facility-\d+$/);
      const params=new URLSearchParams(item.hash.split('?')[1]);
      assert.deepEqual([...params.keys()],['country','record','at-fda-filing-name']);
      assert.equal(params.get('at-fda-filing-name'),item.nameId);
    }
  }
  assert.equal(decisions,7);
  assert.equal(visited.size,20);
  for(const row of reviewed.rows)assert.equal(directoryFilingName(row.directoryId),row.proprietaryNameId);
});

test('wrong route, date, source bytes, and same-ID other row fail closed without changing decisions',()=>{
  const claim=release.claims.find(row=>row.originalId==='K130090'&&row.decisionScope);
  const source=release.sources.find(row=>row.id===claim.sourceId);
  const route={page:'products',record:claim.id,jurisdiction:'US',q:'K130090'};
  const view=decisionFiledNameReferences(route,claim,source);
  assert.equal(view.names.length,3);
  for(const scope of [{page:'evidence'},{jurisdiction:'FR'},{record:''},{q:'non-matching-local-search'}])
    assert.equal(decisionFiledNameReferences({...route,...scope},claim,source),undefined);
  for(const wrong of [{date:'2026-11-30'},{jurisdiction:'CA'},{decisionScope:{...claim.decisionScope,recordNumber:77}},
    {decisionScope:{...claim.decisionScope,productCode:'GGN'}},{sourceId:'untrusted'}])
    assert.equal(decisionFiledNameReferences(route,{...claim,...wrong},source),undefined);
  assert.equal(decisionFiledNameReferences(route,claim,{...source,sha256:'f'.repeat(64)}),undefined);
  assert.equal(filedApplicationHref(view.names[0].hash,new URL('https://example.invalid/TradeIntelligence/?private=omit')),
    'https://example.invalid/TradeIntelligence/'+view.names[0].hash);
});
