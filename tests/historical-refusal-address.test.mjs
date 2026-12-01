import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalRefusalAddress} from '../src/historical-refusal-address.ts';

const release=JSON.parse(readFileSync(new URL('../public/data/release.json',import.meta.url)));
const receipt=JSON.parse(readFileSync(new URL('../lanes/c-fda-identity/registration-identity-receipt.json',import.meta.url)));
const claim=release.claims.find(c=>c.id==='fda-refusal-line-ca5a98fe036e92e7ea23');
const sourceOf=c=>release.sources.find(s=>s.id===c.sourceId);
const source=sourceOf(claim);
const other=release.claims.find(c=>c.grain===claim.grain&&c.id!==claim.id);

test('one existing refusal gets the exact dated manufacturer-reported address with no weekly registration change',()=>{
  assert.deepEqual(historicalRefusalAddress(claim,source),{
    fei:'3009022753', refusalDate:'2026-04-21',
    locator:'REFUSAL_ENTRY_2024-Oct2026.csv, data row 50318 (line 50319 at end of record)',
    line1:'Southern Cross Road',line2:'',locality:'Bray',province:'Co. WICKLOW',country:'IE'
  });
  assert.deepEqual(release.claims.filter(c=>historicalRefusalAddress(c,sourceOf(c))).map(c=>c.id),[claim.id]);
  assert.deepEqual(receipt.projection.unresolved_feis,['3002806856','3009022753']);
});

test('never attaches on altered identity, date, locator, receipt or the other genuine FDA source',()=>{
  for(const patch of [
    {id:other.id},{title:'Different manufacturer'},{originalId:'3008386529'},{date:'2026-04-22'},
    {locator:other.locator},{topic:'organization'},{jurisdiction:'IE'},{grain:'FDA shipment line'}
  ])assert.equal(historicalRefusalAddress({...claim,...patch},source),undefined);
  for(const patch of [
    {sha256:'0'.repeat(64)},{url:'https://example.com/2024.zip'},{accessMethod:'official-index'}
  ])assert.equal(historicalRefusalAddress(claim,{...source,...patch}),undefined);
  assert.equal(historicalRefusalAddress({...claim,sourceId:other.sourceId},sourceOf(other)),undefined);
});
