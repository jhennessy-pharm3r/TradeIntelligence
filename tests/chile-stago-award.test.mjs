import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,ws:false},appType:'custom'});
const {ChileStagoAward,selectChileStagoAward}=await vite.ssrLoadModule('/src/ChileStagoAward.tsx');
test.after(()=>vite.close());
const route=(q='',jurisdiction='CL',page='organization',record='')=>({q,jurisdiction,page,record});
test('Exact notice, award and party identifiers select one award with two distinct lines',()=>{
 for(const q of ['2107-99-LE25','ocds-70d2nz-2107-99-LE25','77632565','CL-MP-3102','CL-MP-39668'])
  assert.deepEqual(selectChileStagoAward(route(q)).map(x=>x.id),['42947652','42947653']);
 assert.deepEqual(selectChileStagoAward(route('42947653','CL','products')).map(x=>x.id),['42947653']);
 assert.deepEqual(selectChileStagoAward(route('','CL','products')).map(x=>x.id),['42947652','42947653']);
 for(const r of [route('39430'),route('STA Compact Max'),route('4294765'),route('42947653','AU'),route('42947653','CL','trade'),route('42947653','CL','products','other')])
  assert.equal(selectChileStagoAward(r).length,0);
});
test('Exact item evidence renders the right quantity and preserves the award limits',()=>{
 const html=renderToStaticMarkup(createElement(ChileStagoAward,{route:route('42947653')}));
 assert.match(html,/4 rolls at CLP 569,074 each/);
 assert.match(html,/CLP 2,276,296/);
 assert.match(html,/does not establish delivery, payment, regulatory authorization or a shipment/);
 assert.match(html,/Neither line prints a catalogue reference/);
 assert.doesNotMatch(html,/465,441/);
 assert.match(html,/q=2107-99-LE25&amp;country=CL/);
 const list=renderToStaticMarkup(createElement(ChileStagoAward,{route:route('2107-99-LE25')}));
 assert.match(list,/q=42947653&amp;country=CL/);
});
