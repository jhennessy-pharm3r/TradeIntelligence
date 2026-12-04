import assert from 'node:assert/strict';
import test from 'node:test';
import {globalNetworkHref,globalNetworkEntryHref,readGlobalNetwork} from '../src/global-network-route.ts';

test('one Network route carries only a validated literal search, source jurisdiction and map context',()=>{
  const hash='#/global-network?q=Exact+REF+1%3F&country=US&geo=DE';
  const route={page:'overview',q:'Exact REF 1?',jurisdiction:'US',record:''};
  assert.deepEqual(readGlobalNetwork(hash),{status:'valid',route,geography:'DE'});
  assert.equal(globalNetworkHref(route,'DE'),hash);
  assert.equal(globalNetworkEntryHref('#/organization?record=fda-facility-3003943960&q=Exact+REF+1%3F&country=US&geo=DE&org-view=facilities&at-atlas-view=workspace'),hash);
  assert.equal(readGlobalNetwork('#/organization?q=Stago'),null);
  assert.equal(readGlobalNetwork('#/global-networking?country=US'),null);
  assert.equal(globalNetworkEntryHref('#/products?q=REF&country=US&geo=DE'),'#/global-network?q=REF&country=US');
});

test('ambiguous or malformed Network scope is blocked; legacy first-pick values do not become valid Network queries',()=>{
  for(const input of ['?q','?q=','?q=++','?q=x#unparsed','?q=one&q=one','?q=one&%71=two','?q=one?country=US','?country=us','?country=','?country=ZZ','?country=CA&country=US','?record=accepted-looking','?geo=DE&geo=FR','?geo=ZZZ','?geo=ZZ','?q=%FB','?q=%','?q=%00','?q='+('q'.repeat(161)),'/partial',
    '?private_field=private-sentinel','/bad?country=US']){
    assert.deepEqual(readGlobalNetwork('#/global-network'+input),{status:'blocked'},input);
  }
  for(const hash of ['#/GLOBAL-NETWORK?q=secret','#/global%2dnetwork?q=secret','#global-network?q=secret']){
    assert.deepEqual(readGlobalNetwork(hash),{status:'blocked'},hash);
  }
  assert.equal(globalNetworkEntryHref('#/organization?q=x&%71=another'),'#/global-network?scope=unavailable');
  assert.equal(globalNetworkEntryHref('#/organization?q=%'),'#/global-network?scope=unavailable');
  assert.equal(globalNetworkEntryHref('#/overview?Q=one'),'#/global-network?scope=unavailable');
  assert.equal(globalNetworkEntryHref('#/organization?country=US?unknown'),'#/global-network?scope=unavailable');
});
