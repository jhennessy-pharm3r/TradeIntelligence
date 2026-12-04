import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildRuntimeInventory} from './runtime-input-inventory.mjs';
import {analyticalExport,parseAnalysisView} from '../src/analytics/analytical-table.ts';
import {evidenceExportRows} from '../src/evidence-export.ts';
import {administrativeRegisterView} from '../src/administrative-instrument-register.ts';
import {canadaEquipmentEvidence} from '../src/canada-mdall-equipment.ts';
import {mdallGrain} from '../src/mdall-policy.ts';
import {parseRoute,routeHref,validateRelease} from '../src/model.ts';
import {productAnalytics} from '../src/product-analytics.ts';
import {productRegisterCoverage} from '../src/product-register-coverage.ts';
import {tfdaInstrumentEvidence} from '../src/tfda-instrument-evidence.ts';

const root=fileURLToPath(new URL('..',import.meta.url));
export const reportPath='docs/audits/international-instrument-primary-owners.json';
const itProjection='lanes/d-j-it-rdm-instruments/runtime.json';
const itReceipt='lanes/d-j-it-rdm-instruments/receipt.json';
const twProjection='lanes/d-j-tfda-instruments/runtime.json';
const twReceipt='lanes/d-j-tfda-instruments/receipt.json';
const caProjection='lanes/d-j-i-canada-reader/runtime.json';
const caMoreProjection='lanes/d-j-i-canada-instruments-reader/runtime.json';
const caReceipt='lanes/d-j-ca-mdall/receipt.json';
const caMoreReceipt='lanes/d-j-ca-mdall-other-equipment/receipt.json';
const caAdmission='lanes/d-j-ca-mdall-canonical/admission.json';
const releasePath='public/data/release.json';
const view='src/ProductRegisterCoverage.tsx';
const inputDefinitions=[
  [itProjection,'supporting projection','src/product-register-coverage.ts'],
  [itReceipt,'source-only replay receipt',null],
  [caProjection,'runtime detail companion','src/canada-mdall-equipment.ts'],
  [caMoreProjection,'runtime detail companion','src/canada-mdall-equipment.ts'],
  [caReceipt,'source-only replay receipt',null],
  [caMoreReceipt,'source-only replay receipt',null],
  [caAdmission,'canonical admission projection','src/mdall-policy.ts'],
  [twProjection,'supporting projection','src/tfda-instrument-evidence.ts'],
  [twReceipt,'source-only replay receipt',null],
];
const rendererBindings={
  IT:['src/AdministrativeInstrumentRegister.tsx','src/administrative-instrument-register.ts'],
  CA:['src/CanadaEquipmentEvidence.tsx','src/canada-mdall-equipment.ts'],
  TW:['src/TfdaInstrumentEvidence.tsx','src/tfda-instrument-evidence.ts'],
};
const read=(p,d=root)=>readFileSync(join(d,p));
const parsed=(p,d=root)=>JSON.parse(read(p,d));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const ids=rows=>rows.map(r=>r.id).sort(cmp);
const sorted=rows=>[...rows].sort(cmp);
const route=country=>parseRoute('#/products?country='+country);
const caKey=({device})=>device.original_licence_no+'/'+device.device_id;
const admissionKey=r=>r.licenceNumber+'/'+r.deviceId;

export function verifyInternationalInstrumentBindings(inventory){
  const modules=new Map(inventory.modules.map(m=>[m.path,m]));
  const inputs=new Map(inventory.inputs.map(m=>[m.path,m]));
  const products=inventory.routeInputs['#/products'];
  const own=(from,to)=>assert(modules.get(from)?.imports.some(i=>!i.typeOnly&&i.target===to),from+' no longer imports '+to);
  assert(products?.roots.includes(view)&&modules.get(view)?.reachableFromMain,'Owning Products register is detached');
  own('src/main.tsx',view);
  for(const [renderer,selector] of Object.values(rendererBindings)){
    own(view,renderer);own(renderer,selector);
    assert(products.reachable.includes(renderer),'A primary renderer is not reachable from Products');
  }
  return inputDefinitions.map(([path,role,consumer])=>{
    const input=inputs.get(path);
    assert(input,'Missing tracked input: '+path);
    assert.deepEqual(input.directConsumers,consumer?[consumer]:[],'Unexpected direct consumers for '+path);
    assert.equal(input.reachableFromMain,Boolean(consumer),'Unexpected runtime admission for '+path);
    assert.equal(products.reachable.includes(path),Boolean(consumer),'Unexpected Products admission for '+path);
    return {path,role,sha256:input.sha256,directRuntimeConsumer:consumer};
  });
}

function verifyExports(release,r,cohort){
  const id='product-'+cohort.id, columns=[{key:'identifier',label:'Register identifier',primary:true}];
  const url=routeHref({...r,q:'placeholder-test-search'});
  const candidates=cohort.rows.map(row=>{
    const view=row.canonicalClaimId?row.detailHref:url;
    const [path,query]=view.split('?');
    const params=new URLSearchParams(query);
    params.set('q','placeholder-test-search');
    params.set('at-products-cohort',cohort.id);
    if(!row.canonicalClaimId)params.set('at-products-observation',row.id);
    return {id:row.id,cells:{identifier:row.sourceIdentifier},detail:{href:path+'?'+params}};
  });
  const table=analyticalExport(id,{cohort:cohort.cohort,grain:cohort.grain,releaseId:release.releaseId,limit:cohort.limits},
    parseAnalysisView(url,id,columns,[]),columns,candidates);
  assert.equal(table.cohort,cohort.cohort);
  assert.deepEqual(table.rows.map(row=>[row.row_id,row.values.identifier]),cohort.rows.map(row=>[row.id,row.sourceIdentifier]));
  const canonicalIds=evidenceExportRows(release,{...r,page:'evidence'}).map(row=>row.claim_id);
  for(const [i,item] of table.rows.entries()){
    const observation=cohort.rows[i];
    assert(item.detail_route,'Exact analytical export link unexpectedly dropped: '+item.row_id);
    const [path,query]=item.detail_route.split('?');
    assert.equal(path,'#/products');
    assert.equal(new URLSearchParams(query).has('q'),false,'Public export contains search input');
    if(cohort.cohort==='supporting'){
      assert.equal(observation.canonicalClaimId,undefined);
      assert.deepEqual(Object.fromEntries(new URLSearchParams(query)),{
        country:r.jurisdiction,'at-products-cohort':cohort.id,'at-products-observation':item.row_id,
      });
      assert(!canonicalIds.includes(item.row_id),'Supporting table row leaked into canonical Evidence export');
    }else{
      assert.equal(new URLSearchParams(query).get('record'),observation.canonicalClaimId);
      assert.equal(canonicalIds.filter(claim=>claim===observation.canonicalClaimId).length,1,
        'Each existing Canada companion must have exactly one canonical export owner');
    }
  }
}

function auditedRows({release,it,itProof,tw,twProof,ca,caMore,caProof,caMoreProof,admission}){
  const common=(country,kind,rows,status,visible)=>{
    assert.equal(new Set(ids(rows)).size,rows.length,'Duplicate '+kind+' native key');
    const r=route(country);
    const coverage=productRegisterCoverage(r);
    assert.deepEqual(coverage.map(c=>[c.jurisdiction,c.reviewed,c.inView]),[[country,rows.length,rows.length]]);
    const analytical=productAnalytics(release,r).cohorts;
    assert.deepEqual(analytical.map(c=>[c.id,c.cohort]),[[kind,status]],'Unexpected additional analytical owner');
    assert.deepEqual(sorted(analytical[0].rows.map(x=>x.sourceIdentifier)),ids(rows),'Different analytical and reader keys');
    verifyExports(release,r,analytical[0]);
    for(const key of ids(rows)){
      const parsed=parseRoute(routeHref({...r,q:key}));
      assert.deepEqual(visible(parsed),[key],'Exact Products reader scope differs for '+country+' key '+key);
    }
    for(const outside of [{jurisdiction:'US'},{page:'trade'},{record:'another-detail'},{jurisdiction:''}]){
      assert.deepEqual(visible({...r,...outside}),[],'Register reader is visible outside its primary scope');
    }
    return rows.sort((a,b)=>cmp(a.id,b.id));
  };

  const itView=r=>administrativeRegisterView(it,r).rows?.map(x=>x.registerKey)??[];
  assert.equal(itProof.scope.ordinaryInstrumentSourceRows,10);
  assert.equal(it.records.length,itProof.scope.ordinaryInstrumentSourceRows);
  assert.equal(it.partyLabel,'Manufacturer as reported');
  assert.equal(it.dateLabel,'Initial notification completed');
  assert(it.records.every(r=>r.registerKey===r.typeAsFiled+'/'+r.identifierAsFiled&&r.typeAsFiled==='1'));
  const italy=common('IT','italy',it.records.map(x=>({id:x.registerKey})),'supporting',itView);
  assert.deepEqual(itView({...route('IT'),q:'ST GENESIA'}),['1/2172798','1/2294393']);
  assert.deepEqual(itView({...route('IT'),q:'2294393'}),[],'A number is not a compound RDM key');

  const twView=r=>tfdaInstrumentEvidence(r)?.rows.map(x=>x.licenceIdAsFiled)??[];
  assert.equal(twProof.scope.selectedPermitKeys,6);
  assert.equal(tw.records.length,twProof.scope.selectedPermitKeys);
  assert(tw.records.every(r=>r.locators.length===2));
  const twLocators=tw.records.flatMap(r=>r.locators.map(l=>l.logicalRecordIncludingHeader));
  assert.equal(new Set(twLocators).size,twProof.scope.selectedSourceRows);
  const taiwan=common('TW','taiwan',tw.records.map(x=>({id:x.licenceIdAsFiled})),'supporting',twView);
  assert(tw.records.some(r=>/^衛署/.test(r.licenceIdAsFiled))&&tw.records.some(r=>/^衛部/.test(r.licenceIdAsFiled)));
  for(const row of taiwan)assert.deepEqual(twView({...route('TW'),q:row.id.match(/\d+/u)[0]}),[],'A Taiwan suffix is not a licence key');

  // These readers provide an original-source companion, not a second published licence–device occurrence.
  assert.deepEqual(ca.equipment.map(({licence,...source})=>source),caProof.projection.equipment);
  assert.deepEqual(ca.company,caProof.projection.company);
  const priorLicences=new Map(caProof.projection.licences.map(l=>[l.original_licence_no,l]));
  for(const {device,licence} of ca.equipment)assert.deepEqual(licence,priorLicences.get(device.original_licence_no));
  assert.deepEqual(caMore.equipment,caMoreProof.equipment);
  assert.deepEqual(caMore.companies,caMoreProof.companies);
  assert.equal(caMoreProof.coverage.priorTupleOverlap,0);
  assert.deepEqual([ca.equipment.length,caMore.equipment.length],[4,8]);
  const byAdmission=new Map(admission.rows.map(x=>[admissionKey(x),x]));
  const byClaim=new Map(release.claims.filter(x=>x.grain===mdallGrain).map(x=>[x.originalId,x]));
  const caView=r=>{
    const v=canadaEquipmentEvidence(r);
    return v?[...v.equipment,...v.additionalEquipment].map(caKey):[];
  };
  const canada=common('CA','canada',[...ca.equipment,...caMore.equipment].map(row=>{
    const id=caKey(row), a=byAdmission.get(id), claim=byClaim.get(id);
    assert(a&&claim?.mdallScope,'No exact canonical owner '+id);
    assert.equal(a.filedCompanyId,row.licence.company_id);
    assert.deepEqual([a.deviceLabel,a.deviceAdded,a.deviceRemoved,a.parentFirstIssue,a.parentEnd,a.parentRefresh],
      [row.device.trade_name,row.device.first_licence_dt,row.device.end_date,row.licence.first_licence_status_dt,
        row.licence.end_date,row.licence.last_refresh_dt],'Parent metadata and device chronology diverged: '+id);
    assert.deepEqual([claim.mdallScope.licenceNumber,claim.mdallScope.deviceId,claim.mdallScope.filedCompanyId],
      [a.licenceNumber,a.deviceId,a.filedCompanyId]);
    return {id,existingCanonicalClaimId:claim.id};
  }),'canonical',caView);
  assert.equal(canada.length,admission.rows.length);
  assert.equal(canada.length,byClaim.size);
  assert.deepEqual([new Set(admission.rows.map(r=>r.licenceNumber)).size,new Set(admission.rows.map(r=>r.deviceId)).size],[9,11]);
  assert.deepEqual(sorted(canada.filter(x=>x.id.endsWith('/812253')).map(x=>x.id)),['69138/812253','97027/812253']);
  assert.deepEqual(caView({...route('CA'),q:'83441/812253'}),[],'Device ID alone cannot define a different parent pair');

  for(const [country,rows] of [['IT',italy],['TW',taiwan]]){
    const published=release.claims.filter(c=>c.jurisdiction===country);
    assert(rows.every(row=>!published.some(c=>c.originalId===row.id)),'Supporting key conflicts with published owner');
  }
  return {italy,canada,taiwan};
}

export function replayInternationalInstrumentOwnership(directory=root){
  const pins=verifyInternationalInstrumentBindings(buildRuntimeInventory(directory));
  const load=p=>parsed(p,directory);
  const release=validateRelease(load(releasePath));
  const it=load(itProjection), tw=load(twProjection), ca=load(caProjection), caMore=load(caMoreProjection);
  const rows=auditedRows({release,it,itProof:load(itReceipt),tw,twProof:load(twReceipt),ca,caMore,
    caProof:load(caReceipt),caMoreProof:load(caMoreReceipt),admission:load(caAdmission)});
  const mdallClaims=release.claims.filter(c=>c.grain===mdallGrain);
  const claimSlice=mdallClaims.map(c=>[c.id,c.originalId,c.sourceId,c.locator,c.mdallScope]);
  return {schemaVersion:1,primaryRoute:'#/products',primaryEntry:view,
    interpretation:'Semantic primary readers, not every static consumer. Analytics and Atlas context use existing projections without owning new records.',
    inputs:pins,canonicalMdallSlice:{path:releasePath,sha256OfOrderedIdentityAndProof:sha(JSON.stringify(claimSlice))},
    cohorts:[
      {jurisdiction:'IT',reader:rendererBindings.IT[0],ownership:'Supporting Products analytics export only; excluded from canonical Evidence export.',
        exportScopes:{productAnalytics:'supporting',canonicalEvidence:'excluded'},
        roles:'Manufacturer as filed, type 1; initial notification completed is not licence issue or effective date.',
        provenance:{licenceUrl:it.licenceUrl,reportDate:it.sourceReportDate,capturedOn:it.retrievedOn},
        key:'Register type × RDM number',rows:rows.italy,coverage:{instrumentKeys:10}},
      {jurisdiction:'CA',reader:rendererBindings.CA[0],ownership:'Source detail companions to existing canonical claims; no additional export rows.',
        exportScopes:{productAnalytics:'canonical',canonicalEvidence:'same admitted pairs once'},
        roles:'Company ID as filed on parent licence; device and parent dates are separate.',
        provenance:{licenceUrl:ca.licenceUrl,firstReceiptCapturedOn:ca.retrievedOn,secondReceiptCapturedOn:caMore.capturedOn},
        key:'Parent licence × internal device ID',rows:rows.canada,coverage:{pairs:12,parentLicences:9,distinctDeviceIds:11,firstReceiptCompanions:4,secondReceiptCompanions:8}},
      {jurisdiction:'TW',reader:rendererBindings.TW[0],ownership:'Supporting Products analytics export only; excluded from canonical Evidence export.',
        exportScopes:{productAnalytics:'supporting',canonicalEvidence:'excluded'},
        roles:'Manufacturer as filed; reported issue date and archive/capture dates are separate.',
        provenance:{licenceUrl:tw.licenceUrl,archivePackagingDate:tw.archivePackagingDate,capturedOn:tw.retrievedOn},
        key:'Complete printed licence ID (prefix and suffix)',rows:rows.taiwan,coverage:{licenceIds:6,sourceRowLocators:12}},
    ],
    limits:['Do not sum unlike grains or count source companion and canonical views twice.',
      'Tracked reviewed inputs only; no new publisher capture, disclosure, rule or equipment/source changes.',
      'No cross-jurisdiction identity, material detail, authorization, commercial or site/partner inference.']};
}

export function validateInternationalInstrumentOwnership(saved,directory=root){
  const replay=replayInternationalInstrumentOwnership(directory);
  assert.deepEqual(saved,replay,'International instrument ownership changed; review before refreshing exact pins');
  return replay.cohorts.map(c=>[c.jurisdiction,c.coverage]);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='--emit')process.stdout.write(JSON.stringify(replayInternationalInstrumentOwnership(),null,2)+'\n');
  else console.log(JSON.stringify(validateInternationalInstrumentOwnership(parsed(reportPath))));
}
