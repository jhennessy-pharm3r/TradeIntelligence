import assert from 'node:assert/strict';
import {test} from 'node:test';
import receipt from '../lanes/b-h-pharmac-decision/receipt.json' with {type:'json'};
import runtime from '../lanes/b-h-i-public-procurement-reader/runtime.json' with {type:'json'};
import {pharmacProcurementView,publicProcurementView} from '../src/public-procurement.ts';
const r=(q='',jurisdiction='',page='products',record='')=>({q,jurisdiction,page,record});

test('runtime projects only allowlisted names, day-grain administrative dates and source pins',()=>{
  const pick=(obj,...keys)=>Object.fromEntries(keys.map(k=>[k,obj[k]]));
  const stage=(row,...extra)=>({...pick(row,'supplierAsNamed','pageDate','footerDate',...extra),
    source:{...pick(row.source,'url','sha256'),locator:row.locator}});
  assert.deepEqual(runtime,{publisher:receipt.issuer,jurisdiction:receipt.jurisdiction,
    retrievedUtcDate:receipt.retrievedUtcDate,licence:pick(receipt.licence,'attribution','url'),
    consultation:stage(receipt.proposal,'consultationClosingDate','proposedListingDate'),
    announcement:stage(receipt.decision,'listingDateAsAnnounced')});
  assert.notEqual(runtime.consultation.supplierAsNamed,runtime.announcement.supplierAsNamed);
  assert.notEqual(runtime.announcement.footerDate,runtime.announcement.pageDate);
});

test('one NZ process, US order preserved, no cross-filter association',()=>{
  assert.equal(publicProcurementView(r()).unitedStates.mode,'entry');
  assert.equal(publicProcurementView(r()).newZealand.mode,'entry');
  assert.equal(publicProcurementView(r('0001360170')).newZealand,undefined);
  assert.equal(publicProcurementView(r('Pharmac')).unitedStates,undefined);
  for(const query of ['Pharmac','Diagnostica Stago Pty Ltd','Diagnostica Stago Pty Limited','2024-10-01','2024-07-25']){
    assert.equal(pharmacProcurementView(r(query,'NZ')).process,runtime);
  }
  for(const query of ['2024-09-13','Triolab','Australia','76130555949','0001360170','STA R Max']){
    assert.equal(pharmacProcurementView(r(query,'NZ')).process,undefined);
    assert.equal(pharmacProcurementView(r(query)),undefined);
  }
  for(const route of [r('','US'),r('','CA'),r('','NZ','organization'),r('','NZ','trade'),
    r('','NZ','evidence'),r('','NZ','partners'),r('','NZ','products','gudid-03607450590265')]){
    assert.equal(pharmacProcurementView(route),undefined);
  }
});
