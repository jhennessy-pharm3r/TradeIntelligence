import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,ws:false},appType:'custom'});
const {KyjovServiceOrder,selectKyjovServiceOrder}=await vite.ssrLoadModule('/src/KyjovServiceOrder.tsx');
test.after(()=>vite.close());
const route=(q='',jurisdiction='CZ',page='organization',record='')=>({q,jurisdiction,page,record});
test('Exact Czech metadata keys match one service order, not the original Compact Max or sthemO',()=>{
  for(const q of ['31455056','29439368','42/24/RIH','00226912','STA Compact Max 3','31455056 ']){
    const row=selectKyjovServiceOrder(route(q));
    assert.equal(row.version,'31455056');
    assert.equal(row.valueCzkExcludingVat,84269.95);
    assert.equal(row.concluded,'2024-12-04');
  }
  for(const r of [route('STA Compact Max'),route('sthemO 301'),route('31927348'),route('59022'),route('31455056','CL'),route('31455056','CZ','trade'),route('31455056','CZ','products','other'),route('','')]){
    assert.equal(selectKyjovServiceOrder(r),null);
  }
});
test('The supporting view separates repair order, published date, commercial limit and original',()=>{
  const html=renderToStaticMarkup(createElement(KyjovServiceOrder,{route:route('31455056','CZ','products')}));
  assert.match(html,/Czech contract register records the agreement/);
  assert.match(html,/CZK 84,269.95 excluding VAT/);
  assert.match(html,/not a record of payment, completed work, an analyzer purchase or an import/);
  assert.match(html,/2024-12-16T18:17:30\+01:00/);
  assert.match(html,/smlouvy\.gov\.cz\/smlouva\/31455056/);
});
