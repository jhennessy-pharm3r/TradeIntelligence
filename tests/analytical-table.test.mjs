import assert from 'node:assert/strict';
import test from 'node:test';
import frozen from '../public/data/release.json' with {type:'json'};
import {selectClaims} from '../src/model.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {analyticalCsv,analyticalExport,analyticalFacets,analyticalSelection,parseAnalysisView,analysisViewHref,
  carryAnalysisParams,defaultColumns} from '../src/analytics/analytical-table.ts';
import {canonicalFindingRows,canonicalSourceRows,heldEvidenceRows,evidenceViewHref,readEvidenceView} from '../src/analytics/evidence-register.ts';

const route={page:'evidence',q:'',jurisdiction:'',record:''};
const cols=[{key:'label',label:'Label',primary:true},{key:'basis',label:'Basis'},{key:'qty',label:'Count',defaultVisible:false}];
const scope={cohort:'supporting',grain:'One exact receipt row',releaseId:'pin',context:{country:'FR',pageSearchApplied:true},limit:'No record promotion.'};
const fixtures=[
  {id:'b',cells:{label:'Ligne 2',basis:'Official',qty:12},detail:{href:'#/evidence?q=PRIVATE&record=b&at-any-search=SECRET'}},
  {id:'a',cells:{label:'Ligne 12',basis:'Official',qty:2}},
  {id:'e',cells:{label:'Ligne 11',basis:'Official',qty:2}},
  {id:'c',cells:{label:'Ligne 3',basis:null,qty:null}},
  {id:'x',cells:{label:'\u200b =COMMAND("a,b")',basis:'First-party',qty:0}},
];
const facets=analyticalFacets(fixtures,[{key:'basis',label:'Basis'}]);
const parse=(hash)=>parseAnalysisView(hash,'fixt',cols,facets);

test('scoped global input, filters, tolerant typed URL and stable sort agree with pagination',()=>{
  assert.deepEqual(defaultColumns(cols),['label','basis']);
  const view=parse('#/evidence?country=FR&q=town&at-fixt-size=50&at-fixt-page=900&at-fixt-sort=qty&at-fixt-direction=desc&at-fixt-columns=qty&at-fixt-f-basis=%22Official%22');
  assert.deepEqual(view.visible,['label','qty']);
  assert.deepEqual(view.sort,{key:'qty',direction:'desc'});
  assert.deepEqual(analyticalSelection(fixtures,cols,view).filtered.map(x=>x.id),['b','a','e']);
  assert.equal(analyticalSelection(fixtures,cols,view).page,1);
  assert.deepEqual(analyticalSelection(fixtures,cols,{...view,filters:{basis:'null'}}).filtered.map(x=>x.id),['c']);
  assert.deepEqual(parse('#/evidence?at-fixt-columns=unknown&at-fixt-sort=evil&at-fixt-direction=desc&at-fixt-f-basis=%22bad%22').visible,['label']);
  assert.deepEqual(parse('#/evidence?at-fixt-f-basis=%22bad%22').filters,{});
  const numbers=fixtures.concat(Array.from({length:25},(_,i)=>({id:'n'+i,cells:{label:'Scoped '+i,basis:'Official',qty:100+i}})));
  const chosen=analyticalSelection(numbers,cols,{...view,pageSize:10,page:2});
  assert.equal(chosen.filtered.length,28);
  assert.equal(chosen.items.length,10);
  assert.equal(chosen.page,2);
  assert.equal(chosen.pages,3);
  const href=analysisViewHref('#/evidence?q=town&country=FR&at-other-size=50','fixt',{...view,page:2},cols);
  assert.match(href,/\bq=town&country=FR&at-other-size=50/);
  assert.equal(parse(href).page,2);
  assert.equal(carryAnalysisParams('#/evidence?q=town&record=a',href,'fixt').includes('at-other'),false);
  assert.equal(carryAnalysisParams('https://agency.test/raw',href,'fixt'),'https://agency.test/raw');
});

test('table exports exact filtered rows and visible columns with metadata, null, and spreadsheet safety',()=>{
  const view=parse('#/evidence?at-fixt-search=ligne&at-fixt-sort=qty&at-fixt-direction=asc');
  const selected=analyticalSelection(fixtures,cols,view).filtered;
  assert.deepEqual(selected.map(x=>x.id),['a','e','b','c']);
  const out=analyticalExport('fixt',scope,view,cols.filter(c=>view.visible.includes(c.key)),selected);
  assert.deepEqual(out.fields,['label','basis']);
  assert.equal(out.row_count,4);
  assert.equal(out.rows[2].detail_route,'#/evidence?record=b');
  assert.equal(out.rows.at(-1).values.basis,null);
  assert.equal(out.filters.tableSearchApplied,true);
  assert.equal(JSON.stringify(out).includes('PRIVATE'),false);
  assert.equal(JSON.stringify(out).includes('SECRET'),false);
  assert.equal(JSON.stringify(out.filters).includes('ligne'),false);
  const csv=analyticalCsv(analyticalExport('fixt',scope,view,cols,[fixtures[4]]));
  assert.match(csv,/"'\u200b =COMMAND\(""a,b""\)"/);
  assert.match(csv,/"dataset","cohort","grain","release_id","filtered_row_count","filter_context","limits","row_id","detail_route","label"/);
  assert.match(csv,/"supporting","One exact receipt row","pin","1"/);
});

test('actual release: 110 published findings, 40 distinct matching source rows and six unpooled reviewed leads',()=>{
  const selected=selectClaims(frozen,route);
  const findings=canonicalFindingRows(frozen,route,selected), sources=canonicalSourceRows(frozen,route,selected), held=heldEvidenceRows(route);
  assert.equal(findings.length,110);
  assert.equal(sources.length,40);
  assert.equal(sources.filter(x=>x.cells.source_class==='Original bytes verified').length,27);
  assert.equal(sources.reduce((sum,x)=>sum+x.cells.findings,0),findings.length);
  assert.equal(held.length,6);
  assert(held.every(x=>!findings.some(y=>y.id===x.id)));
  assert(held.every(x=>String(x.cells.status).startsWith('Held')));
  assert.equal(new Set(findings.map(x=>x.id)).size,110);
  assert(findings.some(x=>x.cells.record_date===null));
  assert.deepEqual(evidenceExportRows(frozen,route).map(r=>r.claim_id),findings.map(x=>x.id));
  const registered={...route,jurisdiction:'FR',q:'STAGO'};
  const acts=selectClaims(frozen,registered);
  assert(acts.length>0);
  assert(canonicalFindingRows(frozen,registered,acts).every(x=>x.cells.jurisdiction==='FR'&&x.detail.href.includes('country=FR')));
  assert(canonicalSourceRows(frozen,registered,acts).every(x=>x.detail.href.includes('at-view=sources')&&x.detail.href.includes('record=')));
  assert.deepEqual(heldEvidenceRows(registered),[]);
  assert.equal(readEvidenceView(evidenceViewHref(route,'#/evidence?at-evidence-held-size=10','held',held[0].id)),'held');
});

test('exports only exact approved product supporting locators, not any analyst state',()=>{
  const scope={cohort:'supporting',grain:'Reviewed source row',releaseId:'fixture',limit:'Unit test'};
  const view={search:'never share',filters:{},visible:[],page:1,pageSize:25,sort:null};
  const expected={
    'supporting-di':['US','supporting-di:03607450589900'],
    canada:['CA','mdall:97027/812253'],
    brazil:['BR','anvisa:80102511327'],
    italy:['IT','italy-rdm:1/2172798'],
    taiwan:['TW','tfda:衛署醫器輸字第020967號'],
  };
  const detail=(kind,id,country,rowId=id,route='products',dataset='product-'+kind)=>{
    const p=new URLSearchParams({country,q:'private search','at-products-cohort':kind,'at-products-observation':id,'at-product-facet':'private'});
    return analyticalExport(dataset,scope,view,[],[{id:rowId,cells:{},detail:{href:'#/'+route+'?'+p}}]).rows[0].detail_route;
  };
  for(const [kind,[country,id]] of Object.entries(expected)){
    const result=detail(kind,id,country);
    const parsed=new URLSearchParams(result.split('?')[1]);
    assert.deepEqual([...parsed],[
      ['country',country],['at-products-cohort',kind],['at-products-observation',id],
    ]);
    assert.equal(detail(kind,id,'XX'),null);
    assert.equal(detail(kind,id,country,id+'-other'),null);
    assert.equal(detail(kind,id,country,id,'evidence'),null);
    assert.equal(detail(kind,id,country,id,'products','unapproved'),null);
  }
  assert.equal(detail('fake','italy-rdm:1/2172798','IT'),null);
  assert.equal(detail('italy','private:Italy','IT'),null);
});
