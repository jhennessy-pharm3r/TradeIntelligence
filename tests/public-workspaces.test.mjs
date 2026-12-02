import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parsePublicWorkspace, publicWorkspaceEntries, publicWorkspaceHash, publicWorkspaceOpenerKey,
  publicWorkspaceReturn, publicWorkspaceUrl,
} from '../src/public-workspaces.ts';

test('independent stable workspace paths do not absorb canonical or arbitrary hash slugs',()=>{
  for(const route of ['material-assessment','regulatory-sources']){
    assert.equal(parsePublicWorkspace(publicWorkspaceHash(route)),route);
    assert.equal(parsePublicWorkspace(publicWorkspaceHash(route)+'?q=private-team-term&unknown=1'),route);
  }
  for(const hash of ['#/overview','#/evidence','#/organization','#/tariff-reference','#/Material-assessment',
    '#/material-assessment/record','material-assessment','https://untrusted.invalid/#/material-assessment','#/__proto__'])
    assert.equal(parsePublicWorkspace(hash),null);
});
test('native copy targets are clean across Pages subpath, outer search, prior hash state and credentials',()=>{
  const from='https://name:unused@example.test/TradeIntelligence/?outer=replace-me#/products?country=US&q=sensitive&record=unrelated';
  assert.equal(publicWorkspaceUrl(from,'regulatory-sources'),'https://example.test/TradeIntelligence/#/regulatory-sources');
  assert.equal(publicWorkspaceUrl('http://127.0.0.1:4173/#/products','material-assessment'),'http://127.0.0.1:4173/#/material-assessment');
  assert.equal(publicWorkspaceUrl('file:///tmp/demo.html?search=a','material-assessment'),'#/material-assessment');
});
test('only editorially supported origins get workbench entries and stable return affordances',()=>{
  assert.deepEqual(publicWorkspaceEntries('products'),['material-assessment']);
  assert.deepEqual(publicWorkspaceEntries('regulation'),['material-assessment','regulatory-sources']);
  assert.deepEqual(publicWorkspaceEntries('evidence'),['regulatory-sources']);
  for(const denied of ['overview','trade','partners','organization','constructor']) assert.deepEqual(publicWorkspaceEntries(denied),[]);
  assert.equal(publicWorkspaceOpenerKey('products','regulatory-sources'),'');
  assert.equal(publicWorkspaceOpenerKey('regulation','material-assessment'),'regulation-material-assessment');
  assert.equal(publicWorkspaceReturn('material-assessment'),'#/products');
  assert.equal(publicWorkspaceReturn('regulatory-sources'),'#/regulation');
});

test('pinned JSON boundaries fail closed for malformed entries instead of dropping contradictory rows',async()=>{
  const {readFileSync}=await import('node:fs');
  const {publicMaterialInputs}=await import('../src/public-material-receipt.ts');
  const receipt=JSON.parse(readFileSync(new URL('../lanes/b-material-ordinary-packaging/receipt.json',import.meta.url)));
  assert.equal(publicMaterialInputs(receipt).examples.length,5);
  assert.equal(publicMaterialInputs(receipt).source.publisherJurisdiction,'GB');
  const contradictory={...receipt.examples[0],associationKind:'unverified-product'};
  assert.deepEqual(publicMaterialInputs({...receipt,examples:[...receipt.examples,contradictory]}),{examples:[]});
  assert.deepEqual(publicMaterialInputs({...receipt,source:{...receipt.source,reuse:undefined}}),{examples:[]});
});
