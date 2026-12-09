import test from 'node:test';
import assert from 'node:assert/strict';
import a from '../src/organization-procurement/va-quantra-award.json' with {type:'json'};

test('one VA Quantra award retains base, administrative change and one exercised option as separate actions',()=>{
  assert.equal(a.case,'36C26126P0353');
  assert.equal(a.samId,'36C26126Q0193');
  assert.equal(a.recipientUEI,'PFFKCTPB2NX2');
  assert.deepEqual(a.actions.map(x=>[x.modification,x.obligationUSD]),[['0',82300],['P00001',0],['P00002',82300]]);
  assert.equal(a.actions.reduce((n,x)=>n+x.obligationUSD,0),a.publicationAmounts.obligatedUSD);
  assert.equal(a.publicationAmounts.allOptionsUSD,411500);
  assert.deepEqual(a.period,{start:'2026-04-01',currentEnd:'2028-03-31',potentialEnd:'2031-03-31'});
  assert.match(a.sources.award,/CONT_AWD_36C26126P0353_3600_-NONE-_-NONE-\/$/);
  assert.ok(!JSON.stringify(a).includes('H25-76-002'));
});

test('public VA originals report historical use separately from award locations and money',()=>{
 const row=a.historicalUse;
 assert.equal(row.facility,'San Francisco VA Health Care System');
 assert.equal(row.unit,'Anesthesia Department');
 assert.equal(row.reportedOwner,'Department of Veterans Affairs');
 assert.equal(row.role,'historical VA-reported use');
 assert.match(row.statement.postedUTC,/^2025-11-22T.*\+00:00$/);
 assert.match(row.justification.postedUTC,/^2026-01-27T.*\+00:00$/);
 assert.deepEqual(row.justification.pages,[1,3]);
 assert.match(row.statement.url,/4236f9f5b40b4985a33bf47181ce4442\/download$/);
 assert.match(row.justification.url,/f0a77a47b36a42cea04c42a4c57399b5\/download$/);
 assert.doesNotMatch(JSON.stringify(row),/00525|Clement Street|Building 200|@va\.gov/);
 assert.equal(a.publicationAmounts.obligatedUSD,164600);
});
