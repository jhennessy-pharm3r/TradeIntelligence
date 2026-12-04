import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import data from '../src/stago-listing-directory.runtime.json' with {type:'json'};
import ledger from '../docs/parity/stago-registration-listing-reconciliation.json' with {type:'json'};
import receipt from '../lanes/c04-ordinary-listing-proof-bridge/receipt.json' with {type:'json'};
import proof from '../src/stago-listing-directory-bridge.runtime.json' with {type:'json'};
import {analyticalExport,analyticalSelection,parseAnalysisView} from '../src/analytics/analytical-table.ts';
import {facilityArchive,selectedFacilityEvidence,selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {selectFdaListingEvidence} from '../src/fda-listing-evidence.ts';
import {directoryFilingName,fdaFilingNameParam,readDirectoryFilingTarget} from '../src/stago-listing-directory-bridge.ts';
import {parseRoute} from '../src/model.ts';
import {selectListingDirectory} from '../src/stago-listing-directory.ts';
const route={page:'products',jurisdiction:'US',q:'',record:''};
test('all source rows and index combinations reconcile without equating source grains',()=>{assert.deepEqual(data.counts,{"listingSourceRows":288,"expandedObservations":457,"distinctCombinations":386,"reportedFeis":7,"distinctCodes":36,"countsByFei":{"2245451":117,"3001573851":11,"3003565434":116,"3003943960":4,"3004737529":9,"3008386529":28,"3014240198":3}});assert.equal(ledger.sourceRows.length,288);assert.equal(ledger.indexRows.length,386);assert.equal(data.rows.reduce((n,r)=>n+r.occurrences,0),457);assert.equal(new Set(data.rows.map(r=>r.id)).size,386);const ids=new Set(data.rows.map(r=>r.id));for(const s of ledger.sourceRows){assert(s.targetIds.length);assert(s.targetIds.every(id=>ids.has(id)));}assert.equal(new Set(data.rows.flatMap(r=>r.sourceOrdinals)).size,288);assert.equal(ledger.sourceRows.reduce((n,r)=>n+r.expandedObservations,0),457);assert.equal(new Set(data.rows.map(r=>JSON.stringify([r.fei,r.label,r.code,r.application]))).size,386);});
test('directory honors regulator scope, exact text, and independent facility anchors',()=>{const all=selectListingDirectory(route);assert.equal(all.length,386);assert.equal(selectListingDirectory({...route,jurisdiction:'FR'}),null);assert.equal(selectListingDirectory({...route,record:'x'}),null);assert.equal(selectListingDirectory({...route,page:'organization'}),null);const filtered=selectListingDirectory({...route,q:'3003943960'});assert(filtered.length>0&&filtered.every(r=>r.cells.fei==='3003943960'));assert(filtered.every(r=>r.detail.href.startsWith('#/organization?country=US&record=fda-facility-3003943960')));assert.equal(selectListingDirectory({...route,q:'zzzz no matching record'}).length,0);});

test('FDA filing link projection matches both pinned cohorts and is limited to the approved literal combinations',()=>{
 const bytes=readFileSync(new URL('../src/stago-listing-directory.runtime.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),receipt.sourceInputs.find(x=>x.path==='src/stago-listing-directory.runtime.json').sha256);
 assert.deepEqual(proof,{
  directoryCommit:receipt.upstreamDirectoryCommit,packagedOn:'2026-11-30',productCode:'JPA',
  archiveFingerprints:receipt.archiveSources.map(({member,sha256,packagingDate})=>{
   assert.deepEqual(packagingDate,[2026,11,30]);return {member,sha256};
  }),
  links:receipt.ordinaryAuditLinks.map(({existingDirectoryId,fei,registrationListingId,fileId,proprietaryNameId,archiveLocators,state})=>{
   assert.equal(state,'exact-filing-tuple-present');
   return [existingDirectoryId,fei,registrationListingId,fileId,proprietaryNameId,archiveLocators];
  }),
 });
 assert.equal(proof.links.length,34);
 assert.equal(new Set(proof.links.map(row=>row[2])).size,23);
 const all=selectListingDirectory(route);
 for(const row of receipt.ordinaryAuditLinks){
  const anchor='#/organization?country=US&record=fda-facility-'+row.fei;
  const href=anchor+'&'+fdaFilingNameParam+'='+row.proprietaryNameId;
  assert.equal(directoryFilingName(row.existingDirectoryId),row.proprietaryNameId);
  assert.equal(all.find(x=>x.id===row.existingDirectoryId).detail.href,href);
  const scoped=parseRoute(href), record=selectedFacilityEvidence(scoped), evidence=selectFdaListingEvidence(record,facilityArchive.sha256);
  const selected=readDirectoryFilingTarget(href,scoped,record,evidence);
  assert.equal(selected.row.id,row.registrationListingId);
  assert.equal(selected.row.fileId,row.fileId);
  assert.equal(selected.label.id,row.proprietaryNameId);
  assert.deepEqual([selected.row.listingRecord,selected.row.codeRecord,selected.label.archiveRecord],row.archiveLocators);
  assert.equal(selected.label.text,data.rows.find(x=>x.id===row.existingDirectoryId).label);
  const returnHref='#/products?country=US&at-stago-registration-directory-search='+row.existingDirectoryId;
  assert.equal(selected.directoryId,row.existingDirectoryId);
  assert.equal(selected.directoryHref,returnHref);
  const columns=[{key:'label',label:'Proprietary name as filed',primary:true}];
  const view=parseAnalysisView(returnHref,'stago-registration-directory',columns,[]);
  const reverse=analyticalSelection(selectListingDirectory(parseRoute(returnHref)),columns,view);
  assert.deepEqual(reverse.filtered.map(x=>[x.id,x.detail.href]),[[row.existingDirectoryId,href]]);
 }
 const ids=new Set(receipt.ordinaryAuditLinks.map(x=>x.existingDirectoryId));
 const verified=new Set(selectFacilityEvidence({page:'organization',q:'',jurisdiction:'US',record:''}).filter(x=>x.kind==='facility').map(x=>x.fei));
 const baselineHref=fei=>verified.has(fei)?'#/organization?country=US&record=fda-facility-'+fei:null;
 const fallbacks=all.filter(row=>!ids.has(row.id));
 assert.equal(fallbacks.length,352);
 for(const row of fallbacks)assert.equal(row.detail?.href??null,baselineHref(row.cells.fei));
 const json=analyticalExport('stago-registration-directory',{cohort:'supporting',grain:'directory',releaseId:'fixture',limit:'fixture'},
  {search:'',filters:{},sort:null,page:1,pageSize:25,visible:['fei']},[{key:'fei',label:'FEI'}],all);
 for(const row of json.rows)assert.equal(row.detail_route,baselineHref(row.values.fei));
 assert.equal(json.row_count,386);
 assert.ok(!JSON.stringify(json).includes(fdaFilingNameParam));
});

test('FDA filing targets fail closed on duplicate or out-of-scope selectors, mismatched archives and wrong locator rows',()=>{
 const base='#/organization?country=US&record=fda-facility-2245451';
 const name=rows=>rows.find(x=>x.fei==='2245451').proprietaryNameId;
 const nameId=name(receipt.ordinaryAuditLinks);
 const exact=base+'&'+fdaFilingNameParam+'='+nameId;
 const scoped=parseRoute(exact), record=selectedFacilityEvidence(scoped), evidence=selectFdaListingEvidence(record,facilityArchive.sha256);
 assert.ok(readDirectoryFilingTarget(exact,scoped,record,evidence));
 const tainted=readDirectoryFilingTarget(exact+'&at-stago-registration-directory-page=2&at-stago-registration-directory-search=arbitrary',scoped,record,evidence);
 assert.ok(tainted);
 assert.equal(tainted.directoryHref,readDirectoryFilingTarget(exact,scoped,record,evidence).directoryHref);
 const cross=receipt.ordinaryAuditLinks.find(x=>x.fei==='3001573851').proprietaryNameId;
 for(const forged of [
  base,base+'&'+fdaFilingNameParam+'='+cross,base+'&'+fdaFilingNameParam+'=9999999999',
  exact+'&'+fdaFilingNameParam+'='+nameId,exact+'&country=US',exact+'&record='+record.id,
  exact+'&q=',exact+'&geo=FR',exact+'&at-atlas-view=workspace',exact+'?extra=1',
  exact.replace('country=US','country=FR'),exact.replace('country=US&',''),
  exact.replace('#/organization','#/evidence'),exact.replace('='+nameId,'=0'+nameId),
 ])assert.equal(readDirectoryFilingTarget(forged,parseRoute(forged),record,evidence),undefined,forged);
 for(const wrong of [
  {fei:'3001573851'},{packagedOn:'2026-12-01'},{productCode:'OTHER'},
  {archives:evidence.archives.map(a=>({...a,sha256:'0'.repeat(64)}))},
  {rows:evidence.rows.map(row=>({...row,codeRecord:row.codeRecord+1}))},
  {rows:evidence.rows.map(row=>({...row,labels:row.labels.map(l=>({...l,archiveRecord:l.archiveRecord+1}))}))},
  {rows:[...evidence.rows,...evidence.rows]},
 ])assert.equal(readDirectoryFilingTarget(exact,scoped,record,{...evidence,...wrong}),undefined);
 assert.equal(readDirectoryFilingTarget(exact,scoped,{kind:'unresolved',id:record.id,fei:record.fei},evidence),undefined);
});

test('counts-only coverage disclosure matches its exact reviewed receipt and is gated to the fixed release and audit',async()=>{
 const {listingCoverageBoundaryFor}=await import('../src/stago-listing-coverage-boundary.ts');
 const file=path=>readFileSync(new URL(path,import.meta.url));
 const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
 const receiptBytes=file('../lanes/c04-listing-coverage-boundary/receipt.json');
 const releaseBytes=file('../public/data/release.json');
 const model=JSON.parse(file('../src/stago-listing-coverage-boundary.runtime.json'));
 const exact=JSON.parse(receiptBytes), parity=JSON.parse(file('../lanes/d-fda-listing-parity/receipt.json'));
 const releaseId=JSON.parse(releaseBytes).releaseId, releaseHash=digest(releaseBytes);
 const c=exact.coverage;
 assert.equal(digest(receiptBytes),'b6615354d1d9b696bcd7682ac737b39799fd206164a403d8825b56577ab4153c');
 assert.deepEqual(model,{
  releaseId,releaseSha256:releaseHash,receiptSha256:digest(receiptBytes),upstreamCommit:exact.upstream_commit,
  packagedOn:exact.packaged_on,checkedOn:parity.checkedOn,ordinaryProofKeys:c.ordinary_proof.upstream_directory_keys,
  literalParityOnlyKeys:c.other_exact_parity_only.upstream_directory_keys,upstreamTextHeldKeys:c.upstream_text_held.upstream_directory_keys,
  originalTextHeldKeys:exact.original_only_keys_separately_held,
  repeatedParityOnlyOccurrences:c.other_exact_parity_only.original_raw_name_occurrences-c.other_exact_parity_only.original_distinct_listing_occurrences,
  repeatedParityOnlyKeys:c.other_exact_parity_only.keys_with_repeated_original_occurrences,
 });
 const witness={
  checkedOn:parity.checkedOn,upstreamCommit:parity.upstream,sourceExportDate:data.upstream.sourceDate,
  reviewedCombinationKeys:parity.counts.upstreamDistinctTuples,exactCombinationKeys:parity.exactTupleMatches,
  labelDifferences:parity.upstreamOnlyKeysHeld,rawExpandedOccurrences:parity.counts.rawExpandedOccurrences,
  distinctListingOccurrences:parity.counts.distinctListingTupleOccurrences,
 };
 assert.deepEqual(listingCoverageBoundaryFor(releaseId,releaseHash,witness),model);
 assert.equal(listingCoverageBoundaryFor('other',releaseHash,witness),undefined);
 assert.equal(listingCoverageBoundaryFor(releaseId,'f'.repeat(64),witness),undefined);
 for(const bad of [
  {checkedOn:'2026-12-04'},{upstreamCommit:'f'.repeat(40)},{sourceExportDate:'2026-12-07'},
  {reviewedCombinationKeys:387},{labelDifferences:0},{exactCombinationKeys:386},{rawExpandedOccurrences:457},
  {distinctListingOccurrences:465},
 ])assert.equal(listingCoverageBoundaryFor(releaseId,releaseHash,{...witness,...bad}),undefined);
 assert.equal(selectListingDirectory(route).filter(row=>row.detail?.href.includes('at-fda-filing-name=')).length,34);
 assert.equal(selectListingDirectory(route).length,386);
});
