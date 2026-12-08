import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {selectTwVwfAgStock,twVwfAgStock as item} from '../src/tw-vwf-ag-customer-stock.ts';
import receipt from '../lanes/tw-recall-title-index-20261208/receipt.json' with {type:'json'};
test('older TFDA VWF:Ag notice keeps dated customer stock and later licence separate',()=>{
 const n=receipt.new_original;
 assert.deepEqual([item.id,item.ref,item.licence,item.basicDiLater,item.udiRow,item.registryRows],[n.id,n.ref,n.licence,n.tudid_later_basic_di,n.tudid_later_projected_row,n.registry_rows]);
 assert.equal(item.customerKits,1);
 for(const page of ['products','regulation'])assert.equal(selectTwVwfAgStock(parseRoute('#/'+page+'?country=TW&q=00518')),item);
 for(const hash of ['#/trade?country=TW&q=00518','#/products?country=TW&q=01191','#/products?country=TW&q=00239','#/products?country=US&q=00518'])assert.equal(selectTwVwfAgStock(parseRoute(hash)),undefined);
});
