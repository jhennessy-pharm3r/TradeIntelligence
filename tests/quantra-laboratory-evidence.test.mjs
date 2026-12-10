import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute} from '../src/model.ts';
import {quantraLabEvidence,selectQuantraLabEvidence} from '../src/quantra-laboratory-evidence.ts';
import yavapai from '../lanes/j-us-yavapai-qplus-use-20261209/narrow-receipt.json' with {type:'json'};
const select=hash=>selectQuantraLabEvidence(parseRoute(hash));
test('Quantra lab evidence keeps scopes, reported use, completed studies and withdrawal distinct',()=>{
 const all=select('#/products?q=Quantra');
 assert.equal(all.length,14);
 assert.deepEqual(all.map(row=>row.kind),['scope','scope','scope','reported-use','withdrawn-study','published-study','published-study','published-study','scope','reported-program','published-study','published-study','published-study','published-study']);
 assert.equal(new Set(all.map(row=>row.id)).size,14);
 assert.equal(select('#/products?q=Quantra&country=FR').length,6);
 assert.equal(select('#/products?q=Quantra&country=EE')[0].kind,'reported-use');
 assert.equal(select('#/products?q=Quantra&country=GB')[0].kind,'withdrawn-study');
 assert.equal(select('#/products?q=Orl%C3%A9ans').length,1);
 assert.equal(select('#/products?q=Mustam%C3%A4e').length,1);
 assert.equal(select('#/products?q=KT-0010').length,1);
 assert.equal(select('#/products?q=KT-0022')[0].id,'ee-eak-m008');
 assert.equal(select('#/products?q=NCT04274699')[0].id,'gb-nct04274699');
 const ch=select('#/products?q=QPlus&country=CH');
 const us=select('#/products?q=QPlus&country=US');
 assert.deepEqual(ch.map(x=>x.id),['ch-nct04210830']);
 assert.deepEqual(us.map(x=>x.id),['us-nct03152461','us-nct05501730']);
 assert.equal(select('#/products?q=QPlus').length,8);
 assert.equal(select('#/products?q=QStat&country=CH').length,0);
 assert.equal(select('#/products?q=KT-0010&country=CH').length,0);
 assert.match(ch[0].observation,/at no charge/);
 assert.match(ch[0].boundary,/38 participants enrolled.*72 pairs.*35 participants/);
 assert.match(us[0].boundary,/302 consented.*25 who did not complete.*277 eligible/);
 assert.match(us[0].sources[0].label,/review, page 17$/);
 assert.equal(us[0].sources[0].url,'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017');

 assert.ok(quantraLabEvidence.filter(row=>row.kind==='scope').every(row=>row.sources.length===2));
 assert.match(quantraLabEvidence[2].sources[0].url,/#page=19$/);
 assert.match(quantraLabEvidence[2].sources[1].url,/#page=20$/);
 for(const hash of ['#/products','#/products?q=Quantra&country=TW','#/products?q=Quantra&record=unknown',
  '#/products?q=3000000028','#/products?q=stago','#/products?q=KT-0010&country=FR','#/regulation?q=Quantra','#/trade?q=Quantra']){
  assert.deepEqual(select(hash),[],hash);
 }
});

test('Yavapai historical reported use is one exact QPlus case with distinct registry dates',()=>{
 const rows=select('#/products?q=NCT05501730&country=US');
 assert.equal(rows.length,1);
 const r=rows[0], {report,registry,site}=yavapai;
 assert.equal(r.id,'us-'+registry.id.toLowerCase());
 assert.match(r.title,new RegExp(site.asFiled));
 assert.match(r.observation,/October 2019.*HemoSonics.*research ethics review fees and data extraction/);
 assert.match(r.boundary,new RegExp(report.beforeAnalyzed+' cases before and '+report.afterAnalyzed+' after.*'+registry.actualEnrollment+' enrolled'));
 assert.deepEqual(r.dates.map(d=>d.value),[report.reportedUseIntroducedMonth,registry.studyStart,registry.studyCompletion,report.publishedDate]);
 assert.match(r.boundary,/not a purchase, installation date, present inventory/);
 assert.deepEqual(r.sources.map(x=>x.url),['https://pmc.ncbi.nlm.nih.gov/articles/PMC10109219/','https://clinicaltrials.gov/study/NCT05501730']);
 for(const q of ['#/products?q=NCT05501730&country=CH','#/products?q=QStat&country=US','#/products?q=QPlus+pediatrics&country=US','#/regulation?q=NCT05501730&country=US']) assert.deepEqual(select(q),[]);
});

test('Réunion keeps the institutional program and historical study separate without an exact registry join',()=>{
 const rows=select('#/products?country=FR&q=R%C3%A9union');
 assert.deepEqual(rows.map(r=>r.kind),['reported-program','published-study']);
 assert.match(rows[0].observation,/four Quantra analyzers across its point-of-care program/);
 assert.match(rows[0].boundary,/does not allocate analyzers to any campus/);
 assert.equal(rows[0].sources[0].url,'https://chu-reunion-nord.mstaff.co/offer/89030');
 assert.match(rows[1].observation,/100 participants/);
 assert.equal(rows[1].sources[0].url,'https://pubmed.ncbi.nlm.nih.gov/42613202/');
 assert.deepEqual(select('#/products?country=FR&q=QPlus').map(r=>r.id),['fr-reunion-qplus-pmid-42613202']);
 assert.deepEqual(select('#/products?country=FR&q=NCT06585930'),[]);
 assert.deepEqual(select('#/products?country=FR&q=199379'),[]);
 assert.deepEqual(select('#/products?country=US&q=Réunion'),[]);
 assert.doesNotMatch(JSON.stringify(rows),/2024-A01342|50 no-charge|€1|marche|call-off/i);
});

test('Dokkyo supports single historical QPlus research without inferring recall lot or current registry status',()=>{
 const rows=select('#/products?country=JP&q=39755469');
 assert.equal(rows.length,1);
 assert.match(rows[0].observation,/50 participants enrolled.*21054/);
 assert.match(rows[0].boundary,/not proof of a purchase, installation, present use/);
 assert.equal(rows[0].sources[1].url,'https://dept.dokkyomed.ac.jp/dep-k/shien/research/files/committee/202309record.pdf#page=12');
 for(const q of ['3000000028','jRCT1032220207','KT-0010','KT-0022'])assert.deepEqual(select('#/products?country=JP&q='+q),[]);
 assert.deepEqual(select('#/products?country=FR&q=39755469'),[]);
});

test('two Benelux studies are independently scoped by PMID, site and country',()=>{
 const nl=select('#/products?q=39256077&country=NL');
 const be=select('#/products?q=41452040&country=BE');
 assert.deepEqual(nl.map(x=>x.id),['nl-maastricht-qplus-pmid-39256077']);
 assert.deepEqual(be.map(x=>x.id),['be-jolimont-qplus-pmid-41452040']);
 assert.match(nl[0].observation,/100 samples analyzed by both methods/);
 assert.match(be[0].observation,/January to June 2024/);
 assert.deepEqual(be[0].dates.map(x=>x.value),['2024-01','2024-06','2025-12-26']);
 for(const hash of ['#/products?q=39256077&country=BE','#/products?q=41452040&country=NL','#/products?q=39256077&country=NL&record=unknown'])assert.deepEqual(select(hash),[]);
});
