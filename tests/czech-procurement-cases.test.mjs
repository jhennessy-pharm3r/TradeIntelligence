import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,ws:false},appType:'custom'});
const {CzechProcurementCases,selectCzechProcurementCases}=await vite.ssrLoadModule('/src/CzechProcurementCases.tsx');
test.after(()=>vite.close());
const route=(q='',jurisdiction='CZ',page='products',record='')=>({q,jurisdiction,page,record});
test('Brno amendment resolves to its single case and cannot add devices or amounts',()=>{
  for(const q of ['26668715','32310252','30254180','24915535','VP/3585/2023']){
    const [c,...other]=selectCzechProcurementCases(route(q));
    assert.equal(other.length,0);assert.equal(c.key,'brno');
    assert.equal(c.filings[1].parent,c.filings[0].native);
  }
  const html=renderToStaticMarkup(createElement(CzechProcurementCases,{route:route('32310252')}));
  assert.equal((html.match(/396,165/g)||[]).length,1);
  assert.match(html,/same case, not a second analyzer/);
  assert.match(html,/q=24915535&amp;country=CZ/);
  assert.doesNotMatch(html,/224,000/);
});
test('Ivančice context is supplies for Compact Max, not Max 3 or a generic trade admission',()=>{
  assert.deepEqual(selectCzechProcurementCases(route('STA Compact Max')).map(x=>x.key),['ivancice']);
  for(const r of [route('STA Compact Max 3'),route('31455056'),route('40467873','CL'),route('40467873','CZ','trade')])
    assert.deepEqual(selectCzechProcurementCases(r),[]);
  assert.equal(selectCzechProcurementCases(route('','CZ','organization')).length,2);
  const html=renderToStaticMarkup(createElement(CzechProcurementCases,{route:route('40467873','CZ','organization')}));
  assert.match(html,/not a purchase of the analyzer/);
  assert.match(html,/CZK 224,000/);
  assert.doesNotMatch(html,/396,165/);
});
