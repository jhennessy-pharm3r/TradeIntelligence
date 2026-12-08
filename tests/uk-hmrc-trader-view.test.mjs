import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildUkTraderView} from '../scripts/build-uk-hmrc-trader-view.mjs';
import {dashboardScopeHref} from '../src/dashboard-route.ts';
import {parseRoute} from '../src/model.ts';
import {analysisViewHref,parseAnalysisView} from '../src/analytics/analytical-table.ts';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const source=name=>read('lanes/g-uk-stago-hmrc-trader-evidence/'+name);
const receipt=source('receipt.json'),pins=source('pins.json'),identity=source('identity.json');
const old=name=>read('lanes/g-uk-stago-hmrc-trader-history/'+name);
const history={pins:old('pins.json'),receipts:Object.assign({},...Array.from({length:9},(_,i)=>old('receipt-'+(2016+i)+'.json')))};
test('UK rolls preserve published role, month, code and original file/row without addresses or inferred flow',()=>{
 const sourceView=buildUkTraderView(receipt,pins,identity,history);
 assert.deepEqual(sourceView,read('src/uk-hmrc-trader.json'));
 assert.equal(sourceView.length,258);
 const by=dir=>sourceView.filter(c=>c.role===dir).flatMap(c=>c.rows);
 assert.equal(by('import').length,358);assert.equal(by('export').length,60);
 assert.deepEqual(sourceView.find(c=>c.month==='202609'&&c.role==='import').rows.map(([code])=>code),
   ['38221900','85285210','85340011','90275000','90279000']);
 assert.equal(sourceView.find(c=>c.month==='202609'&&c.role==='export').rows.length,0);
 for(const c of sourceView)assert.deepEqual(Object.keys(c).sort(),['member','month','partial','role','rows','sourceUrl']);
 const partial=sourceView.filter(x=>x.partial);
 assert.deepEqual(partial.map(x=>[x.role,x.month,x.rows]),[['import','201712',[['90278099',5436]]]]);
 const wrong=structuredClone(receipt); const first=wrong[0].months.find(x=>x.exactCompanyRows.length);
 first.exactCompanyRows[0].companyPostcodeMatchesRegister=false;
 assert.throws(()=>buildUkTraderView(wrong,pins,identity),/unprocessable legal company observation/);
});
test('UK report filters survive full-query analytical edits; ambiguous source selectors remain ambiguous',()=>{
 const init='#/trade?country=GB&x=?&at-uk-hmrc-role=export&at-uk-hmrc-year=2025&at-uk-hmrc-year=2026';
 const global=dashboardScopeHref({...parseRoute(init),q:'90303200'},init);
 assert.deepEqual(new URLSearchParams(global.slice(global.indexOf('?')+1)).getAll('at-uk-hmrc-year'),['2025','2026']);
 const c=[{key:'commodity',label:'Commodity code',primary:true}],id='trade-uk-hmrc';
 const named=analysisViewHref(init,id,{...parseAnalysisView(init,id,c,[]),search:'38221900'},c);
 const p=new URLSearchParams(named.slice(named.indexOf('?')+1));
 assert.equal(p.get('at-uk-hmrc-role'),'export');
 assert.deepEqual(p.getAll('at-uk-hmrc-year'),['2025','2026']);
 assert.equal(p.get('at-trade-uk-hmrc-search'),'38221900');
});
