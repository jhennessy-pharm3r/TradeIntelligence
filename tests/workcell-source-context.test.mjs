import test from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../lanes/workcell-three-scopes-20261208/receipt.json' with {type:'json'};
import {parseRoute} from '../src/model.ts';
import {selectWorkcellSourceContext as select,workcellContext as a} from '../src/workcell-source-context.ts';
import {anvisaNotificationHistory,anvisaWorkcellCancellation,selectBrazilNotificationHistory} from '../src/brazil-anvisa-notification-history.ts';
test('six Workcell design covers preserve the 2022 code cycle, dates and exact descriptions',()=>{
 assert.equal(a.codeCycle,receipt.codeCycle);
 assert.equal(a.approvalDate,receipt.designDate);
 assert.equal(a.applicant,receipt.applicant);
 assert.equal(a.manufacturer,receipt.manufacturer);
 assert.deepEqual(a.california,receipt.california.map(({id,component})=>({id,component})));
 assert.equal(new Set(receipt.california.map(r=>r.sha256)).size,6);
});
test('Workcell contexts match exact jurisdiction and keys, never a catalogue typo or Trade',()=>{
 const get=s=>select(parseRoute(s));
 assert.equal(get('#/products?q=workcell+max').ca.length,6);
 assert.deepEqual(get('#/products?q=OPM-0728&country=US').ca.map(r=>r.id),['OPM-0728']);
 assert.equal(get('#/products?q=OPM-0728&country=FR'),null);
 assert.deepEqual(get('#/products?q=workcell+max&country=FR'),{ca:[],fr:true,br:false});
 assert.deepEqual(get('#/regulation?q=81457600031&country=BR'),{ca:[],fr:false,br:true});
 for(const h of ['#/trade?q=Workcell+Max','#/products?q=814576000331&country=BR','#/products?q=workcell','#/products?q=workcell+max&country=TW'])assert.equal(get(h),null);
});

test('Brazil Workcell uses the same exact cancellation record in both readers',()=>{
 assert.equal(a.brExactDecisionId,anvisaWorkcellCancellation.id);
 assert.equal(a.brDecision,anvisaNotificationHistory.decisions[anvisaWorkcellCancellation.kind].href);
 assert.notEqual(a.brCatalogueAsPrinted,a.brExactDecisionId);
 const route=parseRoute('#/products?q=STA+Workcell+Max&country=BR');
 assert.ok(select(route).br);
 assert.strictEqual(selectBrazilNotificationHistory(route)[0],anvisaWorkcellCancellation);
 assert.deepEqual(selectBrazilNotificationHistory(parseRoute('#/products?q=workcell+max')),[]);
});
