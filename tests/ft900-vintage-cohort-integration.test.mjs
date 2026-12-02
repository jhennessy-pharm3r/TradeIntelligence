import {execFileSync} from "node:child_process";
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {evidenceExportRows} from '../src/evidence-export.ts';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const series=read('lanes/k-i-ft900-2026-vintage-cohort/runtime.json');

test('nine exact historical vintages preserve the original two, with no spliced revised values',()=>{
  assert.deepEqual(series.map(x=>x.statisticalMonth),Array.from({length:9},(_,i)=>`2026-0${i+1}`));
  assert.deepEqual(series.map(x=>x.periods[0].value),[5157,5415,5336,5082,5147,5425,5136,5645,5543]);
  const prior=[read('lanes/k-i-ft900-medical-equipment/runtime.json'),read('src/ft900-sept-2026.runtime.json')];
  for(const [candidate,existing] of series.slice(-2).map((x,i)=>[x,prior[i]])){
    assert.deepEqual(candidate.releaseIds,existing.releaseIds);
    assert.equal(candidate.releaseDate,existing.releaseDate);
    assert.deepEqual(candidate.pdf,existing.pdf);
    assert.deepEqual(candidate.xlsx,existing.xlsx);
    assert.deepEqual(candidate.periods.map(x=>[x.printedLabel,x.value,Boolean(x.revisedMarkerPrinted)]),
      existing.periods.map(x=>[x.printedLabel,x.value,Boolean(x.revisedMarkerPrinted)]));
  }
  assert.equal(series[0].periods[1].printedLabel,'December 2025 (R)');
  assert.equal(series[0].periods[4].printedLabel,'Year-to-Date 2025 (R)');
  assert.equal(series[3].periods[1].printedLabel,'March 2026');
  assert.equal(series[3].periods[1].value,5346);
});

test('each vintage is a national reference-only row with permitted fields and secondary original audit links',()=>{
  const release=read('public/data/release.json');
  const exports=JSON.stringify(evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''}));
  for(const issue of series){
    assert.deepEqual(Object.keys(issue).sort(),[
      'accountingBasis','item','pdf','periods','publishers','releaseDate','releaseIds',
      'seasonallyAdjusted','statisticalMonth','unit','valuationBasis','xlsx']);
    assert.equal(issue.item,'Medical equipment');
    assert.equal(issue.seasonallyAdjusted,true);
    assert.equal(issue.unit,'millions of U.S. dollars');
    assert.equal(issue.accountingBasis,'Census basis (not balance of payments)');
    assert.match(issue.valuationBasis,/excluding (?:import )?duties, freight, insurance and other import charges/);
    assert.equal(issue.periods.length,6);
    assert.ok(issue.periods.every(p=>Number.isSafeInteger(p.value)));
    for(const source of [issue.pdf,issue.xlsx]){
      assert.match(source.sha256,/^[a-f0-9]{64}$/);
      assert.equal(new URL(source.url).hostname,'www.census.gov');
      assert.ok(!release.sources.some(s=>s.url===source.url));
      assert.ok(!exports.includes(source.url));
    }
    assert.equal(issue.pdf.exhibit,8);
    assert.equal(issue.pdf.part,'A');
  }
});
test('the three Q4 2025 issues replay as separate national reference-only projections, never an export',()=>{
  const runtime=read('src/ft900-q4-2025.runtime.json');
  const receipt=read('lanes/k-i-ft900-q4-2025/receipt.json');
  const release=read('public/data/release.json');
  const exports=JSON.stringify(evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''}));
  assert.deepEqual(runtime.map(x=>x.statisticalMonth),['2025-10','2025-11','2025-12']);
  assert.deepEqual(runtime.map(x=>x.periodGrain),['year-to-date','year-to-date','annual']);
  assert.ok(runtime.every(r=>!series.some(v=>v.statisticalMonth===r.statisticalMonth)));
  for(const [i,row] of runtime.entries()){
    const original=receipt.issues[i];
    assert.deepEqual(row.periods.map(p=>[p.printedLabel,p.value]),original.columns.map(p=>[p.label,p.value]));
    assert.equal(row.periods[1].revisedMarkerPrinted,true);
    assert.equal(row.periods[1].period,original.columns[1].period);
    assert.equal(row.releaseDate,original.issued);
    assert.equal(row.item,'Medical equipment');
    assert.equal(row.seasonallyAdjusted,true);
    assert.equal(row.unit,'millions of U.S. dollars');
    assert.equal(row.accountingBasis,'Census basis (not balance of payments)');
    assert.deepEqual(Object.keys(row.xlsx).sort(),['cells','sha256','sheet','url']);
    for(const [index,source] of [row.pdf,row.xlsx].entries()){
      assert.equal(source.sha256,original.sources[index].sha256);
      assert.equal(source.url,original.sources[index].url);
      assert.equal(new URL(source.url).hostname,'www.bea.gov');
      assert.ok(!release.sources.some(s=>s.url===source.url));
      assert.ok(!exports.includes(source.url)&&!exports.includes(source.sha256));
    }
  }
  assert.equal(runtime[2].periods[5].printedLabel,'Annual Change');
  assert.equal(runtime[2].periods[3].value,65978);
  assert.equal(runtime[2].periods[0].value,5122);
  assert.equal(series[0].periods[1].printedLabel,'December 2025 (R)');
  assert.notEqual(series[0].periods[1].value,runtime[2].periods[0].value);
  execFileSync(process.execPath,[new URL('../scripts/build-ft900-q4-2025-runtime.mjs',import.meta.url).pathname,'--check']);
});
test('nine earlier originals complete calendar 2025 without replacing Q4 or the 2026 control',()=>{
  const runtime=read('src/ft900-jan-sep-2025.runtime.json');
  const q4=read('src/ft900-q4-2025.runtime.json');
  const receipt=read('lanes/k-i-ft900-jan-sep-2025/receipt.json');
  const release=read('public/data/release.json');
  const exports=JSON.stringify(evidenceExportRows(release,{page:'evidence',q:'',jurisdiction:'',record:''}));
  const vintages=[...runtime,...q4,...series];
  assert.equal(new Set(vintages.map(row=>row.statisticalMonth)).size,21);
  assert.deepEqual(vintages.slice(0,12).map(row=>row.statisticalMonth),
    Array.from({length:12},(_,i)=>'2025-'+String(i+1).padStart(2,'0')));
  assert.equal(q4[2].periodGrain,'annual');
  assert.deepEqual(series.slice(-2).map(r=>r.statisticalMonth),['2026-08','2026-09']);
  for(const [index,row] of runtime.entries()){
    const original=receipt.issues[index];
    assert.equal(row.statisticalMonth,original.issuePeriod);
    assert.equal(row.releaseDate,original.issued);
    assert.deepEqual(row.releaseIds,original.releaseIds);
    assert.equal(row.periodGrain,'year-to-date');
    assert.deepEqual(row.periods.map(p=>[p.printedLabel,p.value,Boolean(p.revisedMarkerPrinted)]),
      original.columns.map(c=>[c.label,c.value,c.label.endsWith('(R)')]));
    assert.equal(row.periods[1].period,original.columns[1].period);
    assert.deepEqual(Object.keys(row.xlsx).sort(),['cells','sha256','sheet','url']);
    assert.equal(row.annualRevisionNoticePdfPage,original.annualRevisionNoticePdfPage);
    for(const [i,source] of [row.pdf,row.xlsx].entries()){
      assert.equal(source.url,original.sources[i].url);
      assert.equal(source.sha256,original.sources[i].sha256);
      assert.equal(new URL(source.url).hostname,'www.bea.gov');
      assert.ok(!release.sources.some(s=>s.url===source.url));
      assert.ok(!exports.includes(source.url)&&!exports.includes(source.sha256));
    }
  }
  assert.equal(runtime[3].annualRevisionNoticePdfPage,5);
  assert.equal(runtime[3].periods[1].revisedMarkerPrinted,undefined);
  assert.equal(runtime[3].periods[1].value,5722);
  assert.equal(runtime[2].periods[0].value,5666);
  assert.equal(runtime[0].periods[4].revisedMarkerPrinted,true);
  execFileSync(process.execPath,[new URL('../scripts/build-ft900-jan-sep-2025-runtime.mjs',import.meta.url).pathname,'--check']);
});
