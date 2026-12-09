import {test} from 'node:test';
import assert from 'node:assert/strict';
import receipt from '../lanes/j-us-qplus-pediatric-registries-20261209/receipt.json' with {type:'json'};
import {selectQPlusPediatricResearch as select,qplusPediatricResearch as evidence,selectEarlierQPlusPediatricResearch as earlier,selectStanfordQPlusPilot as stanford} from '../src/qplus-pediatric-studies.ts';
const route=(page='products',q='QPlus Pediatrics',jurisdiction='',record='')=>({page,q,jurisdiction,record});
test('QPlus pediatric registry reports two separate planned studies, not real use or a cleared population',()=>{
 const rows=select(route());
 assert.deepEqual(rows.map(r=>[r.id,r.protocol,r.estimatedEnrollment,r.sites.length]),[
   ['NCT07447713','HEMCS-050',240,4],['NCT07597278','HEMCS-051',160,3]
 ]);
 assert.ok(rows.every(r=>r.status==='NOT_YET_RECRUITING'&&r.estimatedStart>'2026-12-09'));
 assert.equal(new Set(rows.flatMap(r=>r.sites.map(s=>s.facility))).size,5);
 assert.ok(rows.every(r=>r.sites.every(s=>!s.facility.includes('Shriners')&&!s.facility.includes('Davis'))));
 assert.equal(evidence.fdaMinAgeAsReviewed,18);
 assert.deepEqual(select(route('regulation','HEMCS-050','CH')).map(r=>r.sites.map(s=>s.city)),[['Zurich']]);
 assert.equal(select(route('products','NCT07597278','CH')).length,0);
 assert.equal(select(route('products','QPlus Pediatrics','US')).flatMap(r=>r.sites).length,6);
 for(const r of [route('trade'),route('organization'),route('partners'),route('products','QStat'),route('products','DEN180017'),route('regulation','QPlus Pediatrics','CA'),route('products','QPlus Pediatrics','US','known-id')])assert.deepEqual(select(r),[]);
});

test('the earlier terminated study is distinct and does not add a planned site or a withdrawal',()=>{
 const t=earlier(route());
 assert.equal(t.id,'NCT05645133');
 assert.equal(t.status,'TERMINATED');
 assert.equal(t.actualEnrollment,93);
 assert.equal(t.sites[0].city,'Miami');
 assert.deepEqual(select(route('products','NCT05645133','US')),[]);
 assert.equal(earlier(route('products','NCT05645133','CH')),null);
 assert.equal(earlier(route('trade')),null);
});

test('QPlus runtime uses stable FDA decision pages and keeps source PDF links out of published assets',()=>{
 assert.deepEqual(evidence.studies,receipt.studies);
 assert.deepEqual(evidence.earlierTerminated,receipt.earlierTerminated);
 assert.equal(evidence.fdaMinAgeAsReviewed,receipt.fdaMinAgeAsReviewed);
 assert.match(evidence.fdaDeNovoRecordUrl,/denovo\.cfm\?id=DEN180017$/);
 assert.match(evidence.fdaModificationRecordUrl,/pmn\.cfm\?ID=K232215$/);
 assert.doesNotMatch(JSON.stringify(evidence),/\/cdrh_docs\//);
});

test('completed Stanford pilot keeps three counts and FDA scope distinct',()=>{
 const t=stanford(route());
 assert.deepEqual([t.id,t.status,t.actualStart,t.actualCompletion],['NCT05295693','COMPLETED','2022-10-13','2023-05-25']);
 assert.deepEqual([t.registryActualEnrollment,t.publicationConsented,t.publicationAnalyzed],[40,63,40]);
 assert.deepEqual([t.registrySite,t.publicationSite,t.city],['Stanford University',"Stanford Medicine Children's Health",'Palo Alto']);
 assert.equal(t.studyUseOnly,true);
 assert.equal(t.pmid,'40095320');
 assert.equal(t.doi,'10.1111/pan.15097');
 assert.equal(t.sources.length,2);
 assert.equal(stanford(route('regulation','NCT05295693','US')),t);
 assert.deepEqual(select(route('regulation','NCT05295693','US')),[]);
 assert.equal(earlier(route('regulation','NCT05295693','US')),null);
 for(const r of [route('products',t.id,'CH'),route('products',t.id,'CA'),route('products','QStat'),route('trade',t.id),route('products',t.id,'US','another-record')])assert.equal(stanford(r),null);
 assert.equal(evidence.fdaMinAgeAsReviewed,18);
});
