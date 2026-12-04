import {test} from 'node:test';
import assert from 'node:assert/strict';
import audit from '../docs/audits/stago-fda-all-partition-gap-replay-2026-12-04.json' with {type:'json'};
import data from '../src/stago-application-gap.runtime.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
import {recoveredApplicationCount,recoveredApplicationLinkCount,selectRecoveredApplications,recoveredApplicationForListing,recoveredApplicationHref,recoveredListingHref} from '../src/stago-application-gap.ts';
import {productAnalytics} from '../src/product-analytics.ts';
const scope={page:'products',q:'',jurisdiction:'US',record:''};
test('only exact non-held primary-code references enter the supporting reader',()=>{
 const held=new Set(['registration-index-0301','registration-index-0369']);
 const expected=audit.rows.flatMap(x=>{
  const listingIds=x.directoryReferences.filter(v=>v.productCode===x.decision.productCode&&!held.has(v.id)).map(v=>v.id);
  return listingIds.length?[{...x.decision,archivePartition:x.archivePartition,listingIds,htmlNameSpacingDifference:x.htmlDifferences?.includes('deviceName')??false}]:[];
 });
 assert.deepEqual(data.rows,expected);
 assert.equal(recoveredApplicationCount,93);assert.equal(recoveredApplicationLinkCount,211);
 assert.deepEqual(selectRecoveredApplications(scope).map(x=>x.row),expected);
 for(const r of expected)for(const id of r.listingIds){assert.equal(recoveredApplicationForListing(id).application,r.application);assert.equal(recoveredListingHref(id),'#/products?q='+r.application+'&country=US&at-stago-registration-directory-search='+id);}
 for(const id of held){assert.equal(recoveredApplicationForListing(id),undefined);assert.equal(recoveredListingHref(id),undefined);}
 for(const key of ['K895255','K910286','K920981'])assert.deepEqual(selectRecoveredApplications({...scope,q:key}),[]);
 for(const [k,a] of Object.entries(data.archives)){
  const p=audit.archives[k];assert.deepEqual(a,{url:p.url,sha256:p.sha256,member:p.member.name,memberDate:p.member.packagedOn,capturedOn:p.capturedUtc.slice(0,10),scannedLogicalRows:p.scannedLogicalRows});
 }
});
test('exact source keys resolve in both directions, not through a name-only ownership inference',()=>{
 const [entry]=selectRecoveredApplications({...scope,q:'K000528'});
 assert.equal(entry.row.applicant,'Sigma Diagnostics, Inc.');
 assert.equal(entry.listings[0].label,'TriniCLOT Lupus Confirm');
 assert.equal(recoveredApplicationHref(entry.row.application),'#/products?q=K000528&country=US');
 assert.equal(selectRecoveredApplications({...scope,q:'TriniCLOT Lupus Confirm'}).some(x=>x.row.application==='K000528'),true);
 for(const route of [{...scope,jurisdiction:'CA'},{...scope,record:'other'},{...scope,page:'organization'}])assert.deepEqual(selectRecoveredApplications(route),[]);
 const cohorts=productAnalytics(release,scope).cohorts;
 const decisions=cohorts.filter(c=>['decision','supporting-decision','denovo'].includes(c.id)).flatMap(c=>c.rows);
 assert.equal(decisions.length,128);assert.equal(new Set(decisions.map(r=>r.sourceIdentifier)).size,128);
 assert.equal(decisions.filter(r=>r.sourceIdentifier==='K000528').length,1);
 assert.equal(decisions.find(r=>r.sourceIdentifier==='K000528').cohort,'supporting');
});
