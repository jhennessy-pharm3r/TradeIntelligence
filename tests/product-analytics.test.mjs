import {test} from 'node:test';
import assert from 'node:assert/strict';
import release from '../public/data/release.json' with {type:'json'};
import {productAnalytics} from '../src/product-analytics.ts';
import {udiRegister} from '../src/udi-equipment-register.ts';
import {parseRoute,selectClaims} from '../src/model.ts';

const route={page:'products',q:'',jurisdiction:'',record:''};
const cohort=(v,key)=>v.cohorts.find(c=>c.id===key);

test('ten explicit evidence grains reconcile independently; catalogue REF is not an edition or DI',()=>{
  const view=productAnalytics(release,route);
  assert.deepEqual(view.cohorts.map(c=>[c.id,c.cohort,c.reviewed,c.rows.length]),[
    ['catalogue','canonical',39,39],['primary-di','canonical',11,11],['decision','canonical',8,8],
    ['supporting-decision','supporting',119,119],['denovo','supporting',1,1],['supporting-di','supporting',7,7],['canada','canonical',12,12],['brazil','supporting',12,12],
    ['italy','supporting',10,10],['taiwan','supporting',6,6]
  ]);
  assert.equal(view.exactRefCount,19);
  assert.equal(view.documentContext.auditedDecisionReferences.length,7);
  assert.equal(view.documentContext.sdsIndexFiles,2);
  assert.equal(view.documentContext.sdsOriginals,0);
  const catalogue=cohort(view,'catalogue').rows;
  const refRows=catalogue.filter(r=>r.sourceIdentifier==='00801');
  assert.equal(refRows.length,3);
  assert(refRows.every(r=>r.evidenceJurisdiction===null&&r.eventDate===null));
  const di=[...cohort(view,'primary-di').rows,...cohort(view,'supporting-di').rows];
  assert.equal(new Set(di.map(r=>r.sourceIdentifier)).size,18);
  assert.equal(new Set(view.cohorts.flatMap(c=>c.rows.map(r=>r.id))).size,
    view.cohorts.reduce((sum,c)=>sum+c.rows.length,0));
  assert(cohort(view,'primary-di').rows.every(r=>r.asFiledRole==='Labeler as filed'));
  assert(!JSON.stringify(view).includes('K852848'));
});

test('jurisdiction, date and certain identity types never imply current approval, family or another market',()=>{
  const italian=productAnalytics(release,{...route,jurisdiction:'IT',q:'ST GENESIA'});
  assert.deepEqual(italian.cohorts.map(c=>c.id),['italy']);
  const r=cohort(italian,'italy').rows;
  assert.equal(r.length,2);
  assert.deepEqual(r.map(row=>row.sourceIdentifier),['1/2172798','1/2294393']);
  assert(r.every(x=>x.eventDateRole==='Initial notification completed'&&x.canonicalClaimId===undefined));
  const canada=cohort(productAnalytics(release,{...route,jurisdiction:'CA',q:'97027/812253'}),'canada');
  assert.equal(canada.rows.length,1);
  assert.equal(canada.rows[0].asFiledRole,'Company ID on parent licence; name from company record');
  assert.equal(cohort(productAnalytics(release,{...route,jurisdiction:'TW',q:'024009'}),'taiwan').rows.length,0);
  assert.equal(cohort(productAnalytics(release,{...route,jurisdiction:'BR',q:'STA Compact Max'}),'brazil').rows.length,2);
  assert.equal(productAnalytics(release,{...route,jurisdiction:'NZ'}).cohorts.length,0);
  assert.equal(productAnalytics(release,{...route,page:'evidence'}),undefined);
  assert.equal(productAnalytics(release,{...route,record:'gudid-03607450590265'}),undefined);
});

test('product scopes and negative document controls stay independent',()=>{
  const ref=productAnalytics(release,{...route,q:'00801'});
  assert.equal(ref.exactRefCount,1);
  assert.equal(cohort(ref,'catalogue').rows.length,3);
  assert.equal(ref.documentContext.showSds,false);
  const decision=productAnalytics(release,{...route,q:'K082248',jurisdiction:'US'});
  assert.deepEqual(decision.documentContext.auditedDecisionReferences,['K082248']);
  assert.equal(cohort(decision,'decision').rows[0].eventDateRole,'FDA decision');
  const noPdf=productAnalytics(release,{...route,q:'K212183',jurisdiction:'US'});
  assert.equal(cohort(noPdf,'decision').rows.length,1);
  assert.equal(noPdf.documentContext.auditedDecisionReferences.length,0);
});

test('additional historical decisions and De Novo are separate supporting register cohorts',()=>{
 const v=productAnalytics(release,{...route,jurisdiction:'US'});
 const s=cohort(v,'supporting-decision').rows,d=cohort(v,'denovo').rows;
 assert.equal(s.length,119);assert.equal(d.length,1);assert.equal(d[0].sourceIdentifier,'DEN180017');
 assert.equal(new Set([...cohort(v,'decision').rows,...s,...d].map(x=>x.sourceIdentifier)).size,128);
 assert(s.every(x=>x.cohort==='supporting'&&!x.canonicalClaimId&&/^K\d{6}$/.test(x.sourceIdentifier)));
 const exact=productAnalytics(release,{...route,jurisdiction:'US',q:'K010324'});
 assert.equal(cohort(exact,'supporting-decision').rows.length,1);
 assert.equal(cohort(exact,'decision').rows.length,0);assert.equal(cohort(exact,'denovo').rows.length,0);
 assert.equal(cohort(exact,'supporting-decision').rows[0].detailHref,'#/products?q=K010324&country=US');
});

test('UDI summary uses the same filed-source search for separate canonical and supporting labels',()=>{
  const us={...route,jurisdiction:'US'};
  for(const [q,canonical,supporting] of [
    ['',11,7],['GS1',11,7],['2022-12-09',4,0],['2016-09-15',5,1],
    ['2022-12-19',4,0],['nonexistent-label-sentinel',0,0],
  ]){
    const scoped={...us,q};
    const source=udiRegister(release,scoped).rows;
    const view=productAnalytics(release,scoped);
    for(const [kind,expected,isPublished] of [['primary-di',canonical,true],['supporting-di',supporting,false]]){
      const rows=cohort(view,kind).rows;
      assert.equal(rows.length,expected,q+':'+kind);
      assert.deepEqual(rows.map(r=>r.sourceIdentifier).sort(),
        source.filter(r=>!!r.publishedClaimId===isPublished).map(r=>r.identity.primaryDi).sort());
      if(isPublished)for(const row of rows){
        const target=parseRoute(row.detailHref);
        assert.equal(target.record,row.canonicalClaimId);
        assert.equal(target.jurisdiction,'US');
        assert(selectClaims(release,target).some(c=>c.id===target.record));
        if(q==='2022-12-09')assert.equal(target.q,row.sourceIdentifier);
      }
    }
  }
  assert.equal(productAnalytics(release,{...us,jurisdiction:'CA',q:'GS1'}).cohorts.some(c=>c.id.endsWith('di')),false);
});

test('the Brazil Products analytics row carries its own original snapshot capture and exact registration link',()=>{
  const v=cohort(productAnalytics(release,{...route,jurisdiction:'BR',q:'81457600059'}),'brazil');
  assert.equal(v.reviewed,12);
  assert.equal(v.rows.length,1);
  const [row]=v.rows;
  assert.equal(row.captureDate,'2026-12-08');
  assert.equal(row.eventDate,'2024-01-15');
  assert.match(row.locator,/114096.*2026-12-08/);
  assert.equal(row.detailHref,'#/products?q=81457600059&country=BR');
  assert.equal(row.canonicalClaimId,undefined);
});
