import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import receipt from '../lanes/j-f-ca-licence-record-scope/receipt.json' with {type:'json'};
import bundle from '../lanes/j-f-ca-licence-reader/runtime.json' with {type:'json'};
import {caLicenceReferenceMode,getCaLicenceReference} from '../src/ca-licence-reference.ts';
import {parseRoute} from '../src/model.ts';

test('Canada runtime equals the exact reviewed source facts, date kinds and approved audit columns only',()=>{
  const bytes=readFileSync(new URL('../lanes/j-f-ca-licence-record-scope/receipt.json',import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),bundle.sourceReceiptSha256);
  assert.deepEqual(Object.keys(bundle),['sourceReceiptSha256','captureDateUtc','jurisdiction','consolidation','guidance','scope','audit','rightsLinks']);
  const {provisions,...remainder}=receipt.consolidation;
  assert.equal(provisions.length,2);
  assert.deepEqual(bundle.consolidation,remainder);
  assert.deepEqual(bundle.guidance,receipt.guidance);
  assert.equal(bundle.captureDateUtc,receipt.capturedOnUtc);
  assert.deepEqual(bundle.scope,receipt.scope);
  assert.equal(bundle.consolidation.effectiveFrom,null);
  assert.equal(bundle.consolidation.effectiveUntil,null);
  assert.equal(bundle.guidance.recordValidity,null);
  assert.deepEqual(bundle.audit.map(p=>[p.key,p.url,p.sha256]),
    ['law-s26.html','law-s44.html','mdall.html','mdel.html'].map((key,i)=>[key,
      receipt.sources[key].finalUrl+(['#s-26','#s-44','',''][i]),receipt.sources[key].sha256]));
  assert.equal(bundle.rightsLinks.federalLaw,receipt.sources['law-reuse.html'].finalUrl);
  assert.equal(bundle.rightsLinks.guidance,receipt.sources['guidance-reuse.html'].finalUrl);
});

test('only the scoped Canadian authority route resolves; no matching to a product, company or arbitrary identity',()=>{
  for(const hash of ['#/regulation','#/regulation?q=MDALL','#/regulation?q=Health+Canada']){
    assert.equal(caLicenceReferenceMode(parseRoute(hash)),'entry',hash);
    assert.equal(getCaLicenceReference(parseRoute(hash)),undefined);
  }
  for(const hash of ['#/regulation?country=CA','#/regulation?q=MDEL&country=CA','#/regulation?q=SOR%2F98-282&country=CA']){
    assert.equal(caLicenceReferenceMode(parseRoute(hash)),'reference',hash);
    assert.equal(getCaLicenceReference(parseRoute(hash)),bundle);
  }
  for(const hash of ['#/trade?country=CA','#/evidence?country=CA','#/products?country=CA','#/organization?country=CA',
    '#/regulation?country=US','#/regulation?q=Stago&country=CA','#/regulation?q=1133&country=CA',
    '#/regulation?q=DELL&country=CA','#/regulation?q=MDEL+999&country=CA','#/regulation?country=CA&record=mdl-555']){
    assert.equal(caLicenceReferenceMode(parseRoute(hash)),'none',hash);
  }
});
