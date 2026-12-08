import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const rows = JSON.parse(readFileSync(new URL('../src/ca-major-importer-view.json',import.meta.url),'utf8'));
test('2012–2024 Canadian filings keep each grain and each unavailable source separate',()=>{
  assert.equal(rows.length,65);
  const category=rows.filter(c=>c.grain.startsWith('HS'));
  assert.deepEqual(rows.filter(c=>!c.available).map(c=>[c.year,c.grain,c.rows.length]),[[2022,'HS6 by reported origin',0],[2015,'HS6',0]]);
  assert.deepEqual(Object.fromEntries(['HS6','HS10','HS6 by reported origin'].map(g=>[g,rows.filter(c=>c.grain===g).reduce((n,c)=>n+c.rows.length,0)])),{'HS6':35,'HS10':37,'HS6 by reported origin':61});
  assert.deepEqual(category.filter(c=>c.year===2015&&c.available).map(c=>[c.grain,c.rows.length]),[['HS10',2],['HS6 by reported origin',4]]);
  assert.ok(category.every(c=>c.rows.every(r=>/^\d+$/.test(r[0])&&r[0].length===(c.grain==='HS10'?10:6)&&(r[4]!==null)===(c.grain==='HS6 by reported origin')&&Number.isInteger(r[6])&&r[6]>1)));
  const origins=rows.flatMap(c=>c.grain==='HS6 by reported origin'?c.rows.map(r=>r[4]):[]);
  assert.equal(new Set(origins).size,6);
  const geo=rows.filter(c=>c.grain==='By reported country').flatMap(c=>c.rows.map(r=>[c.year,r]));
  assert.equal(geo.length,19);
  assert.ok(geo.every(([,r])=>r[0]===null&&r[4]));
  assert.deepEqual(geo.filter(([,r])=>r[4]==='Nauru').map(([year])=>year),[2016]);
  assert.equal(rows.filter(c=>c.grain==='By listed city'&&c.available&&c.rows.length===0).length,13);
});

import {buildMajorImporterView} from '../scripts/build-ca-major-importer-view.mjs';
const names=['HS6','HS10','HS6 by reported origin'];
function fixture(){
  const pins={};
  const cohorts=Array.from({length:13},(_,i)=>i+2012).flatMap(year=>names.map((grain,i)=>{
    const f=year+'-'+i+'.csv',resource='source-'+i,available=!(year===2015&&i===0||year===2022&&i===2);
    pins[f]={year,resource,url:'https://ised-isde.canada.ca/site/ised/sites/default/files/documents/'+f,sha256:'a'.repeat(64),bytes:available?1:0};
    return {year,grain,resource,filename:f,availability:available?'parsed':'publisher-returned-empty-body',
      worksheets:available?[{worksheet:null,matches:[{code:i===1?'0000000042':'000042',row:162,
        filedCompany:'STAGO CANADA LTD./STAGO CANADA LTEE',filedCity:'Toronto',filedProvince:'Ontario',
        ...(i===2?{reportedOriginBucket:'France'}:{})}]}]:null};
  }));
  return {pins,receipt:{publisher:'Innovation, Science and Economic Development Canada',cohorts}};
}

test('projection preserves leading zeros and rejects ambiguous or unaudited inputs',()=>{
  const x=fixture();
  assert.equal(buildMajorImporterView([x])[0].rows[0][0],'000042');
  assert.throws(()=>buildMajorImporterView([x,x]),/duplicate or unexpected cell/);
  const y=fixture();y.receipt.cohorts.pop();assert.throws(()=>buildMajorImporterView([y]),/missing one or more/);
  const z=fixture();z.pins['2012-0.csv'].url='https://example.org/2012-0.csv';
  assert.throws(()=>buildMajorImporterView([z]),/unpinned or invalid origin/);
  const a=fixture();a.receipt.cohorts[0].worksheets[0].matches[0].reportedOriginBucket='False origin';
  assert.throws(()=>buildMajorImporterView([a]),/residual origin data/);
  const b=fixture();b.pins['2015-0.csv'].bytes=1;
  assert.throws(()=>buildMajorImporterView([b]),/unexpected availability/);
});

test('bundled fields match both independently reviewed and pinned source projections exactly',()=>{
  const batches=['g-ca-major-importer-history','g-ca-major-importer-evidence'].map(lane=>{
    const load=file=>JSON.parse(readFileSync(new URL('../lanes/'+lane+'/'+file,import.meta.url),'utf8'));
    return {receipt:load('receipt.json'),pins:load('pins.json')};
  });
  const geo=file=>JSON.parse(readFileSync(new URL('../lanes/g-ca-major-importer-geography/'+file,import.meta.url),'utf8'));
  const pins=geo('pins.json'),receipt=geo('receipt.json');
  assert.deepEqual(rows,buildMajorImporterView(batches,{pins,receipt}));
  const bad=structuredClone(receipt);
  bad[0].result.otherNameCandidates={'other name':1};
  assert.throws(()=>buildMajorImporterView(batches,{pins,receipt:bad}),/unmatched name candidates/);
});

import {dashboardScopeHref} from '../src/dashboard-route.ts';
import {parseRoute} from '../src/model.ts';
test('Trade dashboard edits keep the selected Canadian report and do not clear conflicting source criteria',()=>{
  const selected='#/trade?country=CA&at-ca-cid-report=national-10&at-ca-cid-year=2015';
  const path=dashboardScopeHref({...parseRoute(selected),q:'9027300090'},selected);
  assert.equal(path,'#/trade?q=9027300090&country=CA&at-ca-cid-report=national-10&at-ca-cid-year=2015');
  const conflict='#/trade?q=where?when&at-ca-cid-year=2015&at-ca-cid-year=2022&at-ca-cid-other=ignored';
  const path2=dashboardScopeHref({...parseRoute(conflict),q:'Stago'},conflict);
  const query=new URLSearchParams(path2.split('?',2)[1]);
  assert.deepEqual(query.getAll('at-ca-cid-year'),['2015','2022']);
  assert.equal(query.has('at-ca-cid-other'),false);
  assert.equal(dashboardScopeHref({...parseRoute(selected),page:'products'},selected),'#/products?country=CA');
});

import {analysisViewHref,analyticalFacets,parseAnalysisView,carryAnalysisParams} from '../src/analytics/analytical-table.ts';
test('table controls preserve complete Canadian report scope after a literal question mark',()=>{
  const columns=[{key:'code',label:'Code',primary:true}];
  const facetRows=[{id:'one',cells:{origin:'France'}}];
  const facets=analyticalFacets(facetRows,[{key:'origin',label:'Reported origin'}]);
  const id='trade-ca-cid';
  const hash='#/trade?country=CA&x=?&at-ca-cid-report=national-10&at-ca-cid-year=2015&at-trade-ca-cid-f-origin=%22France%22';
  const current=parseAnalysisView(hash,id,columns,facets);
  assert.deepEqual(current.filters,{origin:'"France"'});
  const sorted=analysisViewHref(hash,id,{...current,sort:{key:'code',direction:'desc'},page:2},columns);
  const after=new URLSearchParams(sorted.slice(sorted.indexOf('?')+1));
  assert.equal(after.get('x'),'?');
  assert.equal(after.get('at-ca-cid-report'),'national-10');
  assert.equal(after.get('at-ca-cid-year'),'2015');
  assert.equal(after.get('at-trade-ca-cid-page'),'2');
  const conflict=hash+'&at-ca-cid-year=2022';
  const retained=carryAnalysisParams('#/trade?country=CA',conflict);
  assert.deepEqual(new URLSearchParams(retained.slice(retained.indexOf('?')+1)).getAll('at-ca-cid-year'),['2015','2022']);
});
