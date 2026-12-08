import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSearchRoute} from '../src/route-search.ts';
import {parseRoute} from '../src/model.ts';

test('same committed query retains only an active unsubmitted draft across other route dimensions',()=>{
  const route=parseRoute('#/products?q=GIR&country=US');
  const state={route,draft:'not submitted'};
  for(const next of [
    {...route,jurisdiction:'FR'},{...route,page:'organization'},{...route,record:'some-record'}
  ]){
    assert.deepEqual(restoreSearchRoute(state,next),{route:next,draft:'not submitted'});
  }
  assert.deepEqual(state,{route,draft:'not submitted'});
});

test('different committed queries replace the draft atomically on search, clear, and native history',()=>{
  const first=parseRoute('#/products?q=GIR&country=US');
  const next=parseRoute('#/products?q=K132076&country=US');
  const forward=restoreSearchRoute({route:first,draft:'K132076'},next);
  assert.deepEqual(forward,{route:next,draft:null});
  const back=restoreSearchRoute({...forward,draft:'another unsent edit'},first);
  assert.deepEqual(back,{route:first,draft:null});
  const clear=parseRoute('#/products');
  assert.deepEqual(restoreSearchRoute(back,clear),{route:clear,draft:null});
});

test('Taiwan Product 360 reader-only navigation restores the scoped reader without dropping the draft',()=>{
 const before={route:{page:'products',q:'00662',jurisdiction:'TW',record:''},draft:'03607450006629'};
 const snapshot={...before.route,twRegister:'snapshot'};
 const on=restoreSearchRoute(before,snapshot);
 assert.equal(on.route.twRegister,'snapshot');
 assert.equal(on.draft,before.draft);
 assert.equal(restoreSearchRoute(on,before.route).route.twRegister,undefined);
});
