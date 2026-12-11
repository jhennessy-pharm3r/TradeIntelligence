import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const root=new URL('../lanes/d-i-fda-drvv-listing-reader/',import.meta.url);
test('new FDA listing and older registry models remain separate at exact replay grain',()=>{
 execFileSync('python',[new URL('project.py',root).pathname,'--check']);
 const d=JSON.parse(readFileSync(new URL('runtime.json',root),'utf8'));
 assert.equal(d.newListing.registrationListingId,'1037823');
 assert.equal(d.newListing.proprietaryNames.length,2);
 assert.equal(d.newListing.roleCodeAsFiled,'11');
 assert.equal(d.newListing.premarketNumberAsFiled,'K263879');
 assert.deepEqual(d.olderReferencedModels.map(x=>x.catalogueREFAsPublished),['00333','00334','00339']);
 assert.ok(d.olderReferencedModels.every(x=>x.registryPremarketAsFiled==='K061805'&&x.registryCatalogueNumberAsFiled===null&&x.unitOfUseDi!==x.primaryDi));
 assert.ok(!('primaryDi' in d.newListing));
 const tw=JSON.parse(readFileSync(new URL('../src/tw-licence-runtime.json',import.meta.url),'utf8'));
 const pair=tw.products.filter(x=>x.licence==='衛署醫器輸字第021934號');
 assert.equal(pair.length,3);
 assert.ok(d.olderReferencedModels.every(x=>pair.some(t=>t.basicDi===x.primaryDi&&t.model===x.registryModelAsFiled)));

});
