import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {selectStGenesiaResearch} from '../src/st-genesia-research.ts';

const r=(q,jurisdiction='',extra={})=>({page:'products',q,jurisdiction,record:'',...extra});

test('Iberian research counts methods sites only, not author affiliations',()=>{
 const all=selectStGenesiaResearch(r('10.1111/ijlh.70168'));
 assert.equal(all.centers.length,12);
 assert.equal(all.france,false);
 assert.deepEqual(['ES','PT'].map(c=>selectStGenesiaResearch(r('PMC13555124',c)).centers.length),[9,3]);
 assert.ok(!all.centers.some(x=>x.centerAsNamed==='Hospital Clínic de Barcelona'));
});

test('registered France, UK sample site, Swiss protocol and publication remain separate',()=>{
 assert.deepEqual(selectStGenesiaResearch(r('NCT05422157','FR')),{iberia:false,france:true,uk:false,publication:false,swissPlanning:false,country:'FR',centers:[]});
 assert.equal(selectStGenesiaResearch(r('IRAS 284810','GB')).uk,true);
 assert.equal(selectStGenesiaResearch(r('ST Genesia','CH')).swissPlanning,true);
 assert.equal(selectStGenesiaResearch(r('ST Genesia','CH')).publication,false);
 assert.equal(selectStGenesiaResearch(r('40961717')).publication,true);
 assert.equal(selectStGenesiaResearch(r('40961717','CA')),null);
});

test('variant, unrelated country, wrong workspace and record drill-through stay untouched',()=>{
 for(const x of [r('86814'),r('86938'),r('03607450868142'),r('Genesia'),r('ST Genesia','US'),r('ST Genesia','', {page:'organization'}),r('ST Genesia','',{record:'current'})])
  assert.equal(selectStGenesiaResearch(x),null);
});

test('the research reader uses the two independently reviewed source receipts',()=>{
 const pins={
  '../lanes/d-i-st-genesia-iberia-study-20261211/receipt.json':'6b34fd83a5b6d7e7ae6c75d9b8c942e2050cfc53f956a53af84db556a0ee6c60',
  '../lanes/d-i-st-genesia-research-witnesses-20261211/receipt.json':'31ed2a99aafcdf5a2aa2edcd4b5161f9dd7f1884fd768fd9343f0f1a5715db71',
 };
 for(const [path,expected] of Object.entries(pins))
  assert.equal(createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex'),expected);
});
