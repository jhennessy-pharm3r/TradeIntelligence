import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {regulatorySourceRows as rows} from '../src/regulatory-source-register-data.ts';
import {blankFilters,coverageMatrix,fields,sourceExport,sourceFilter,sourceReceiptUrl,validateSourceMetadata} from '../src/regulatory-source-register.ts';
const filter=(partial)=>sourceFilter(rows,{...blankFilters,...partial});
const byId=id=>rows.find(r=>r.id===id);
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
test('fixed register metadata reconciles and receipt paths exist; it admits no applicability interval',()=>{
 assert.equal(rows.length,38);
 assert.equal(new Set(rows.map(r=>r.jurisdiction)).size,11);
 assert.equal(new Set(rows.map(r=>r.topic)).size,8);
 assert.deepEqual(Object.fromEntries(['replayed','index','rights','access','referral'].map(k=>[k,filter({coverage:k}).length])),
  {replayed:14,index:14,rights:1,access:2,referral:7});
 for(const r of rows){
  assert.deepEqual([r.effectiveFrom,r.effectiveThrough],[null,null]);
  assert.ok(readFileSync(new URL('../'+r.receipt,import.meta.url)).length>0);
 }
 const safe=read('lanes/f-administrative/reference.json');
 const official=new Set(JSON.stringify(safe).match(/https:[^"]+/g));
 for(const r of filter({coverage:'referral'})){
  assert.ok(official.has(r.source));assert.equal(r.grain,'Agency overview, not a control list');
  assert.equal(r.edition,null);assert.equal(r.automation,'manual');
 }
});
test('source filters intersect exactly and matrix uses filtered source slices, not claim or authority population',()=>{
 assert.deepEqual(filter({jurisdiction:'CA',topic:'device'}).map(r=>r.id),['ca-mdall']);
 assert.deepEqual(filter({jurisdiction:'CA',coverage:'index'}).map(r=>r.id),['ca-customs-tariff','ca-mdel-index']);
 assert.equal(filter({jurisdiction:'US',query:'15057456'}).length,0);
 assert.equal(filter({query:'15057456'})[0].id,'kr-mfds');
 const matrix=coverageMatrix(filter({jurisdiction:'CA'}));
 assert.equal(matrix.length,4);
 assert.equal(matrix.flatMap(row=>Object.values(row.counts)).reduce((a,b)=>a+b,0),4);
 assert.equal(coverageMatrix(filter({query:'NO-MATCH'})).length,0);
});
test('reject nonmetadata, unsafe source URLs, bad dates, duplicate IDs and any applicability interval',()=>{
 for(const patch of [{compound:'not in schema'},{effectiveFrom:'2026-12-02'},{source:'javascript:1'},{source:'https://user@example.test/'},
  {reviewedOn:'2026-02-30'},{jurisdiction:'XX'},{receipt:'lanes/../private.json'},{automation:'adapter',coverage:'referral'}]){
   assert.throws(()=>validateSourceMetadata([{...rows[0],...patch}]),/Invalid regulatory source metadata/);
 }
 assert.throws(()=>validateSourceMetadata([rows[0],rows[0]]),/Invalid/);
});
test('downloads accept exact public IDs only, omit search and extra fields, and retain unknown as null in JSON',()=>{
 const r=byId('ca-mdall'), des='PRIVATE ANALYST QUERY=sentinel';
 const out=sourceExport([{...r,private:des}],['ca-mdall','not-reviewed',des,'ca-mdall']);
 const exported=JSON.parse(out.json);
 assert.equal(out.count,1);assert.equal(exported.sources.length,1);
 assert.deepEqual(Object.keys(exported.sources[0]),[...fields,'receipt_url']);
 assert.equal(exported.sources[0].receipt_url,sourceReceiptUrl(r.receipt));
 assert.ok(out.csv.includes('"'+sourceReceiptUrl(r.receipt)+'"'));
 assert.equal(exported.sources[0].effectiveFrom,null);assert.equal(exported.sources[0].edition,null);
 assert.doesNotMatch(out.json+out.csv,/PRIVATE ANALYST QUERY|not-reviewed/);
 assert.match(sourceExport([{...r,title:'  =2+2'}],[r.id]).csv,/"'  =2\+2"/);
});

test('new official catalogue rows preserve receipt-level metadata and never admit tariff applicability or device records',()=>{
 const receipt=read('lanes/i-regulatory-catalogue-expansion/receipt.json');
 assert.equal(receipt.sources.length,9);
 for(const item of receipt.sources){
  const row=byId(item.id);
  assert.ok(row);for(const [k,v] of Object.entries(item))assert.deepEqual(row[k],v);
  assert.equal(row.coverage,'index');assert.equal(row.automation,'manual');
  assert.equal(row.reviewedOn,receipt.reviewedOn);assert.equal(row.receipt,'lanes/i-regulatory-catalogue-expansion/receipt.json');
  assert.deepEqual([row.effectiveFrom,row.effectiveThrough],[null,null]);
 }
 assert.deepEqual(filter({jurisdiction:'AU'}).map(r=>r.id),['au-working-tariff']);
 assert.deepEqual(filter({jurisdiction:'NZ'}).map(r=>r.id),['nz-working-tariff']);
 assert.equal(receipt.originalRecordsAdmitted,0);
});

test('all audited receipt links are immutable and newly added metadata uses its own checked receipt pin',()=>{
 const paths=new Set(rows.map(r=>r.receipt));
 assert.equal(paths.size,16);
 for(const p of paths){
  const pin=p==='lanes/i-regulatory-catalogue-expansion/receipt.json'
   ?'dc2a856e39ecb33ab924169a4f2bae4c5c327846':p==='lanes/i-priority-regulatory-source-context/receipt.json'?'711b2dfc5352aa1b05d3cfcda60b278ef7df8355':'182a7ebe58d504f4bd8e9edd427e37a5527e88cc';
  assert.equal(sourceReceiptUrl(p),'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/'+pin+'/'+p);
 }
 assert.throws(()=>sourceReceiptUrl('lanes/not-reviewed/receipt.json'),/No reviewed receipt pin/);
 assert.throws(()=>validateSourceMetadata([{...rows[0],receipt:'lanes/not-reviewed/receipt.json'}]),/Invalid regulatory source metadata/);
});


test('priority gap metadata reconciles to the immutable publisher receipt without any underlying rule or product record',()=>{
 const receipt=read('lanes/i-priority-regulatory-source-context/receipt.json');
 assert.equal(receipt.originalRecordsAdmitted,0);
 assert.equal(receipt.sources.length,4);
 assert.deepEqual(rows.filter(row=>row.receipt==='lanes/i-priority-regulatory-source-context/receipt.json').map(row=>row.id).sort(),receipt.sources.map(item=>item.id).sort());
 for(const item of receipt.sources){
  const row=byId(item.id);assert.ok(row);
  for(const [k,v] of Object.entries(item))assert.deepEqual(row[k],v);
  assert.equal(row.coverage,'index');assert.equal(row.automation,'manual');
  assert.deepEqual([row.effectiveFrom,row.effectiveThrough],[null,null]);
 }
});

test('source register spreadsheet guard handles Unicode formula prefixes and preserves exact JSON facts',()=>{
 const r=byId('ca-mdall');
 for(const title of ['\u200b =2+2','\u202e@value','＝2+2','\tplain','\nleading','＋42','－1','＠foo']){
  const out=sourceExport([{...r,title}],[r.id]);
  assert.ok(out.csv.includes('"\''+title+'"'));
  assert.equal(JSON.parse(out.json).sources[0].title,title);
 }
 assert.throws(()=>sourceExport([{...r,receipt:'lanes/not-reviewed/receipt.json'}],[r.id]),/No reviewed receipt pin/);
});
