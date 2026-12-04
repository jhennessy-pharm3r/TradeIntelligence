import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import directory from '../src/stago-listing-directory.runtime.json' with {type:'json'};
import receipt from '../docs/audits/stago-subsequent-code-complete-receipt-2026-12-04.json' with {type:'json'};
import pin from '../docs/audits/stago-subsequent-code-complete-receipt-pin-2026-12-04.json' with {type:'json'};
import runtime from '../src/stago-subsequent-code-evidence.runtime.json' with {type:'json'};
import {subsequentCodeEvidence} from '../src/stago-subsequent-code-evidence.ts';
import {buildProduct360,selectProduct360} from '../src/product-360.ts';
import {networkScope,networkNeighbors,relationshipMeaning} from '../src/product-network.ts';
const kind='listing-application-subsequent-code';
const route={page:'products',q:'',jurisdiction:'US',record:''};
test('runtime projection is derived solely from exact complete FDA receipt',()=>{
 assert.equal(runtime.receiptGitBlob,pin.receiptGitBlob);
 assert.deepEqual(runtime.rows,receipt.rows.map(x=>({application:x.application,primaryCode:x.fields.primaryCode,decisionDate:x.fields.decisionDate,subsequentCodes:x.fields.subsequentCodes,sourceUrl:x.sourceUrl,sourceSha256:x.sourceSha256,observedOn:x.retrievedAtUtc.slice(0,10),sourceLine:x.fields.locators.subsequentCodesLine,references:x.references.map(y=>({id:y.listingId,fei:y.reportedFEI,code:y.reportedCode}))})));
 const expected=runtime.rows.flatMap(r=>r.references.map(x=>[r,x]));
 assert.equal(expected.length,30);assert.equal(new Set(expected.map(([,r])=>r.id)).size,30);
 for(const [r,ref] of expected){
   const row=directory.rows.find(x=>x.id===ref.id);
   const e=subsequentCodeEvidence(row,r.primaryCode,r.decisionDate);
   assert(e);assert.equal(e.application,row.application);assert.equal(e.reportedCode,row.code);assert.equal(e.sourceUrl,r.sourceUrl);assert.equal(e.sourceLine,r.sourceLine);assert.equal(e.sourceSha256,r.sourceSha256);
   for(const changed of [{...row,id:'unknown'}, {...row,fei:'000'}, {...row,code:r.primaryCode},{...row,application:'K000000'}])assert.equal(subsequentCodeEvidence(changed,r.primaryCode,r.decisionDate),null);
   assert.equal(subsequentCodeEvidence(row,'XXX',r.decisionDate),null);
   assert.equal(subsequentCodeEvidence(row,r.primaryCode,'1900-01-01'),null);
 }
});
test('all 30 subsequent-code links are exact, distinct, bidirectional and scope-bound without new nodes',()=>{
 const g=buildProduct360(release);
 const expected=runtime.rows.flatMap(r=>r.references.map(x=>'listing:'+x.id+'|application:'+r.application)).sort();
 const actual=g.edges.filter(e=>e.kind===kind);
 assert.deepEqual(actual.map(e=>e.from+'|'+e.to).sort(),expected);
 assert.equal([...g.nodes.values()].filter(n=>n.kind==='application').length,128);
 assert.equal([...g.nodes.values()].filter(n=>n.kind==='listing').length,384);
 for(const e of actual){
   assert(e.evidence);assert(relationshipMeaning[e.kind].every(Boolean));
   assert(!g.edges.some(x=>x.from===e.from&&x.to===e.to&&x.kind==='listing-application-primary-code'));
   const a=g.nodes.get(e.to),l=g.nodes.get(e.from);
   for(const [from,to] of [[a,l],[l,a]]){
     const d=selectProduct360(g,{...route,q:from.identifier}).find(x=>x.node.id===from.id);
     assert(d?.related.some(r=>r.node.id===to.id&&r.relation===kind&&r.evidence===e.evidence));
     assert.equal(selectProduct360(g,{...route,q:from.identifier,jurisdiction:'CA'}).length,0);
     const s=networkScope(g,{q:from.identifier,jurisdiction:'US'});
     assert(networkNeighbors(s,from.id).some(x=>x.edge===e&&x.node.id===to.id));
     assert(!networkScope(g,{q:from.identifier,jurisdiction:'CA'}).edges.some(x=>x.kind===kind));
   }
 }
});
