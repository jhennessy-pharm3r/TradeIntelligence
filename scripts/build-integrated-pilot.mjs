import {mdallClaims,mdallSources,mdallProjectionPin,mdallReceiptPins} from '../src/mdall-policy.ts';
import {insertSource,insertRows,insertClaim} from '../src/vn-equipment-insert-policy.ts';
import {orderCatalogueClaims,orderCatalogueSource2024,orderCatalogueSource2025} from '../src/catalogue-order-policy.ts';
import {decisionSource,decisionRows,decisionClaim} from '../src/decision-policy.ts';
import {marketSources,marketClaims,sameProjection} from '../src/market-evidence.ts';
import {ownershipSources,ownershipClaims} from '../src/ownership-history.ts';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {catalogueDesignations,catalogueEditions} from '../src/catalogue-policy.ts';
import {corporateKinds,corporatePolicy,roleActors,rolePolicy,roleTopic} from '../src/partner-policy.ts';
import {corporateSources,corporateSupplement} from './corporate-supplement.mjs';
import {accessGudiDEquipment,accessGudiDOptions,equipmentReceiptPin,equipmentOptionReceiptPin,udiReceiptPins,udiRecords,udiClaim,udiSource,udiPublisher,udiUrl,udiRecordKeyUrl} from '../src/udi-policy.ts';
const h=x=>createHash('sha256').update(x).digest('hex');
const manifest=JSON.parse(readFileSync('scripts/integration-inputs.json'));
function pinned(x) {
 const raw=execFileSync('git',['show',x.commit+':'+x.path]);
 if(h(raw)!==x.sha256)throw Error('Source artifact hash mismatch: '+x.path);
 const d=JSON.parse(raw);return d.tables??d;
}
const b=pinned(manifest.identity);
const d=pinned(manifest.products);
const g=pinned(manifest.trade);
const gap=pinned(manifest.refusalGap);
const expectedMonths=Array.from({length:120},(_,i)=>2014+Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0'));
const bins=gap.periods.flatMap(p=>p.countries);
const controls=gap.controls.flatMap(c=>c.countries.flatMap(p=>p.source_observations));
const recordIds=new Set(g.trade_observations.map(r=>r.id));
const coverageFromReport={
  firstMonth:expectedMonths[0],lastMonth:expectedMonths.at(-1),countries:['FR','IE'],
  attempted:bins.length,
  reconciled:bins.filter(b=>['country_month_reconciled','report_no_results'].includes(b.state)).length,
  linesScreened:bins.reduce((n,b)=>n+b.rows_scanned,0),
  exactMatches:gap.trade_observations.length,
  controls:controls.length,
  identities:controls.map(c=>({fei:c.reported_manufacturer_fei,name:c.reported_manufacturer_name,country:c.reported_manufacturer_country,linesScreened:bins.filter(b=>b.country===c.reported_manufacturer_country).reduce((n,b)=>n+b.rows_scanned,0)})),
};
if(!expectedMonths.every((m,i)=>gap.periods[i]?.period===m)||gap.periods.length!==expectedMonths.length||
  !gap.periods.every(p=>p.countries.map(c=>c.country).sort().join(',')==='FR,IE')||
  !bins.every(b=>b.matched===0&&(b.state==='report_no_results'?b.rows_scanned===0:Number.isSafeInteger(b.rows_scanned)&&b.rows_scanned===b.expected_from_summary&&b.source_observations.length===0))||
  coverageFromReport.attempted!==gap.totals.attempted_country_months||coverageFromReport.linesScreened!==gap.totals.observed_refusal_lines||
  coverageFromReport.reconciled!==gap.totals.reconciled_country_months||coverageFromReport.reconciled!==bins.length||
  coverageFromReport.exactMatches!==0||coverageFromReport.identities.map(i=>i.country).join(',')!=='FR,IE'||coverageFromReport.controls!==2||!controls.every(c=>recordIds.has(c.id))||
  !gap.controls.every(c=>c.reconciled_original_id)||gap.national_group_totals_proven!==null||gap.refusal_rate!==null)throw Error('Scoped FDA report receipt does not reconcile');
const ref='public/data/release.json';
const baseline=JSON.parse(execFileSync('git',['show','08454d8e93761ca49b013fdb7f6e89cb7a424068:'+ref]));
const entries=[
 [b,'evidence-stago-us-american-bioproducts','stago-former-us-name','Stago’s former U.S. name','organization','US','Corporate name history','Stago U.S. milestones','', 'first-party-record'],
 [b,'evidence-lemgo-lehbrinksweg','stago-lemgo-site','Lemgo instruments and consumables site','organization','DE','Company-reported site','Lemgo facility directory','', 'first-party-record'],
 [b,'evidence-lemgo-makes-00801','partner-tcoag-makes-00801','Tcoag Deutschland GmbH: manufacturing establishment','partners','VN','Manufacturing establishment named in device declaration','632785','00801','official-index'],
 [b,'evidence-stago-device-owner-00801','partner-stago-owns-device-00801','Diagnostica Stago S.A.S.: device owner','partners','VN','Device owner named in device declaration','632785','00801','official-index'],
 [b,'evidence-frouard-makes-58832','partner-sd-makes-58832','SD Innovation SAS: manufacturing establishment','partners','VN','Manufacturing establishment named in device declaration','651213','58832','official-index'],
 [b,'evidence-stago-distributes-sd-aggregometer','partner-stago-distributes-aggregometer','Diagnostica Stago S.A.S.: aggregometer distributor','partners',null,'Manufacturer-described distributor, product family only','Distributor listing','', 'first-party-record'],
 [b,'evidence-medigroup-authorization-2024','role-medigroup-authorization-2024','Medigroup Vietnam Co., Ltd.: listed-device authorization','partners','VN','Authorization for specified devices','70516871','', 'official-index'],
 [b,'evidence-medigroup-00801-2026','role-medigroup-submits-00801','Medigroup Vietnam Co., Ltd.: regulatory submitter','partners','VN','Submitter named in device declaration','632785','00801','official-index'],
 [b,'evidence-group-stago-us','org-stago-us','Diagnostica Stago, Inc.: U.S. subsidiary','organization',null,'Subsidiary','1985','', 'first-party-record'],
 [b,'evidence-group-biocytex','org-biocytex','BioCytex joins Stago','organization',null,'Reported acquisition','1994','', 'first-party-record'],
 [b,'evidence-group-synapse','org-synapse','Stago acquires Synapse','organization',null,'Reported acquisition','2009','', 'first-party-record'],
 [b,'evidence-group-hemosonics','org-hemosonics','Stago acquires HemoSonics','organization',null,'Reported acquisition','2017','', 'first-party-record'],
 [b,'evidence-group-dsrv','org-dsrv','DSRV Inc.: group-listed entity','organization',null,'Reported group affiliation','DSRV Inc.','', 'first-party-record'],
 [b,'evidence-group-agro-bio','org-agro-bio','Agro-Bio: group-listed name','organization',null,'Reported group affiliation','Agro-Bio','', 'first-party-record'],
 [b,'evidence-trinity-coagulation-asset-sale','org-trinity-coagulation-assets','Trinity Biotech’s coagulation-business sale','organization',null,'Scoped business acquisition','0001193125-14-136374','', 'official-index'],
];

const bCorporateKinds = {
 'stago-former-us-name':'historical-name','org-stago-us':'subsidiary','org-biocytex':'acquisition',
 'org-synapse':'acquisition','org-hemosonics':'acquisition','org-dsrv':'group-affiliation',
 'org-agro-bio':'group-affiliation','org-trinity-coagulation-assets':'acquisition',
};
const catalogueScopes=new Map();
for(const [key,scope] of Object.entries(catalogueEditions)){
 const docId='doc:de:'+key;
 const src=d.source_documents.find(x=>x.id===docId);
 const variants=d.product_variants.filter(x=>x.document_id===docId);
 if(src?.public!==true||src.access_method!=='original_bytes_verified'||src.vintage!==scope.edition||
    !/^[0-9a-f]{64}$/.test(src.sha256)||variants.length!==scope.refs.length)
   throw Error('Unsupported source edition '+key);
 for(const ref of scope.refs){
   const product=variants.filter(v=>v.ref===ref);
   if(product.length!==1)throw Error('Duplicate or missing catalogue reference '+key+':'+ref);
   const [v]=product;
   const c=d.evidence_claims.find(x=>x.id===v.evidence_id);
   const p=d.products.find(x=>x.id===v.product_id);
   if(v.scope!=='catalogue_observation'||v.edition!==scope.edition||v.market!==scope.sourceMarket||
      !Array.isArray(v.pdf_pages)||!v.pdf_pages.length||v.pdf_pages.some((n,i)=>!Number.isSafeInteger(n)||n<1||(i>0&&n<=v.pdf_pages[i-1]))||
      c?.scope!=='exact_reference'||c?.subject_id!==v.id||c.document_id!==docId||
      c.locator!=='PDF page(s) '+v.pdf_pages.join(', ')||!c.fact.includes('catalogue reference '+ref)||p?.name!==catalogueDesignations[ref])
      throw Error('Scope/REF/source mismatch for '+key+':'+ref);
   const id=key==='na'&&ref==='00801'?'product-sta-maxi-reducer':key==='en'&&ref==='58832'?'product-ta-8v':'product-catalogue-'+key+'-'+ref;
   const title=p.family_id==='family:stago:ta-platelet-aggregometers'?p.name+' platelet aggregometer':p.name;
   entries.push([d,c.id,id,title,'products',null,'Catalogue observation',ref,ref,'original-bytes']);
   catalogueScopes.set(id,{edition:scope.edition,language:scope.language,publicationRegion:scope.publicationRegion,designation:p.name,pdfPages:v.pdf_pages});
 }
}
const sourceMap=new Map(baseline.sources.map(s=>[s.id,{...s,accessMethod:'original-bytes'}]));
const claims=baseline.claims.map(c=>({...c,relatedKey:'',facilityClaimId:''}));
for(const [dataset,cid,id,title,topic,jurisdiction,grain,originalId,relatedKey,accessMethod] of entries){
 const c=dataset.evidence_claims.find(x=>x.id===cid);
 const s=dataset.source_documents.find(x=>x.id===c?.document_id);
 if(c?.status!=='directly_documented'||!s||(s.access!=='public'&&s.public!==true)||
   !['link_and_facts_only','link_and_factual_summary_only'].includes(s.rights??s.rights_status))throw Error('Ineligible source claim '+cid);
 const sourceId=s.id.replaceAll(':','-');
 sourceMap.set(sourceId,{id:sourceId,title:s.title,publisher:s.publisher,url:s.url,retrievedAt:s.reviewed_on??s.retrieval_date,sha256:s.sha256??null,rights:'link-only',accessMethod});
 const facility=b.facilities.find(f=>f.id==='lemgo-lehbrinksweg'&&f.evidence_ids.includes('evidence-lemgo-lehbrinksweg'));
 const roleRule=rolePolicy[id];
 const role=roleRule&&b.trading_relationships.find(x=>x.id===c.subject_id&&x.evidence_ids.includes(cid));
 let roleProfile;
 if(roleRule){
   if(!role||role.id!==roleRule.relationshipId||role.actor_organization_id!==roleRule.actorId||
      role.counterparty_organization_id!==roleRule.counterpartyId||sourceId!==roleRule.sourceId||
      (role.product_reference??'')!==roleRule.ref||relatedKey!==roleRule.ref||role.is_transaction_evidence||
      (role.market==='VN'?jurisdiction!=='VN':jurisdiction!==null))
     throw Error('Role does not match its reviewed identity/source/scope '+id);
   const actor=b.organizations.find(x=>x.id===role.actor_organization_id)?.name;
   const counterparty=b.organizations.find(x=>x.id===role.counterparty_organization_id)?.name??null;
   if(actor!==roleActors[roleRule.actorId]||counterparty!==(roleRule.counterpartyId?roleActors[roleRule.counterpartyId]:null)||
      c.observed_on!==roleRule.observedOn||role.valid_from!==roleRule.validFrom||role.valid_until!==roleRule.validUntil||jurisdiction!==roleRule.jurisdiction)throw Error('Unsupported actor, date or scope '+id);
   roleProfile={actor,counterparty,affiliation:roleRule.affiliation,affiliationSubject:roleActors[roleRule.affiliationEntityId],affiliationClaimId:roleRule.affiliationClaimId,
     observedOn:c.observed_on??null,observedAs:roleRule.observedAs,
     validFrom:role.valid_from,validUntil:role.valid_until};
 } else if(topic==='partners')throw Error('Unclassified role '+id);
 const corporateKind=bCorporateKinds[id];
 let corporateProfile;
 if(corporateKind){
   const r=(corporateKind==='historical-name'?b.organization_aliases:b.organization_relationships)
       .find(x=>x.id===c.subject_id&&x.evidence_ids.includes(cid));
   if(!r)throw Error('Corporate relation not found '+id);
   corporateProfile={kind:corporateKind,date:r.transaction_date??r.valid_from,through:r.valid_until};
 }
 const siteLink=!!role&&role.relationship_role==='declared_manufacturing_establishment'&&role.facility_id===facility?.id&&role.product_reference===relatedKey&&role.actor_organization_id===facility?.organization_id;
 const catalogueScope=catalogueScopes.get(id);
 let locator=c.section??c.locator;
 let limit=c.limitation??c.limitations;
 let finding=catalogueScope?title+' appears as catalogue reference '+relatedKey+' in this publication.':c.summary??c.fact;
 if(id==='stago-lemgo-site'){
   if(!facility?.street||!facility.postal_code||!facility.city||facility.country!=='DE') throw Error('No documented Lemgo address');
   finding='Stago lists the site at '+facility.street+', '+facility.postal_code+' '+facility.city+', Germany, for instruments and consumables.';
 }
 if(id==='org-trinity-coagulation-assets'){
   const scope=b.organization_relationships.find(x=>x.id===c.subject_id)?.scope;
   finding='Trinity reported a worldwide coagulation-business sale to Diagnostica Stago S.A.S. that covered three companies’ share capital ('+
     scope.acquired_share_capital.join('; ')+'), coagulation assets only from '+scope.coagulation_assets_only.join(' and ')+
     ', and an assignment of leasing arrangements in '+scope.assigned_lease_area+'.';
   locator='Form 20-F, Item 10, p. 49, coagulation product line divestiture';
   limit='Buyer identity and transaction scope are seller-reported. This is not a purchase of all of Trinity Biotech or the two asset sellers, or evidence of a current ownership or trading relationship.';
 }
 claims.push({id,title,topic:roleProfile?roleTopic(roleProfile.affiliation):topic,jurisdiction,date:c.observed_on??c.observation_date??null,status:'documented',grain,finding,limit,sourceId,locator,originalId,relatedKey,facilityClaimId:siteLink?'stago-lemgo-site':'',...(catalogueScope?{catalogueScope}:{}),...(roleProfile?{roleProfile}:{}),...(corporateProfile?{corporateProfile}:{})});
}
for(const [id,title,kind,jurisdiction,date,sourceId,locator,originalId,finding,limit] of corporateSupplement){
 const source=corporateSources[sourceId]??b.source_documents.find(s=>s.id===sourceId&&s.access==='public'&&s.rights==='link_and_facts_only');
 if(!source||!Object.hasOwn(corporateKinds,kind)||sourceMap.has(sourceId)&&sourceMap.get(sourceId).url!==source.url)
   throw Error('Unreviewed corporate supplement source '+id);
 sourceMap.set(sourceId,{id:sourceId,title:source.title,publisher:source.publisher,url:source.url,retrievedAt:source.reviewed_on??'2026-12-01',sha256:null,rights:'link-only',accessMethod:source.accessMethod??'first-party-record'});
 claims.push({id,title,topic:'organization',jurisdiction,date:null,status:'documented',grain:kind==='merger'?'Merger by absorption':kind==='subsidiary'?'Listed subsidiary':'Reported group affiliation',finding,limit,sourceId,locator,originalId,relatedKey:'',facilityClaimId:'',corporateProfile:{kind,date,through:null}});
}
for(const c of g.trade_observations){
 const a=g.import_refusals.archives.find(x=>x.id===c.source_document_id);
 if(!a||a.status!=='independent_original_replay'||a.rights_status!=='public_link_only'||c.observation_kind!=='fda_refusal_line'||c.match_status!=='exact_reported_manufacturer_fei_and_name'||c.judging_jurisdiction!=='US'||!/^\d+$/.test(c.reported_manufacturer_fei))throw Error('Unsupported trade observation '+c.id);
 sourceMap.set(a.id,{id:a.id,title:'FDA refusal archive '+a.period,publisher:a.publisher,url:a.url,retrievedAt:baseline.asOf,sha256:a.archive_sha256,rights:'link-only',accessMethod:'original-bytes'});
 claims.push({id:c.id,title:c.reported_manufacturer_name,topic:'trade',jurisdiction:c.judging_jurisdiction,date:c.date,status:'documented',grain:'FDA refusal line',finding:'FDA reported this manufacturer name with FEI '+c.reported_manufacturer_fei+' and product code '+c.reported_fda_product_code+'.',limit:c.limitations,sourceId:a.id,locator:c.locator,originalId:c.reported_manufacturer_fei,relatedKey:'',facilityClaimId:''});
}
for (const [id,policy] of Object.entries(corporatePolicy)){
 const c=claims.find(row=>row.id===id);
 if(c?.sourceId!==policy.sourceId||c.corporateProfile?.kind!==policy.kind||
   c.corporateProfile.date!==policy.date||c.corporateProfile.through!==policy.through||
   ('locator' in policy&&(c.locator!==policy.locator||c.jurisdiction!==policy.jurisdiction)))throw Error('Corporate profile does not match reviewed dates/type '+id);
}
for(const s of ownershipSources){
 if(sourceMap.has(s.id))throw Error('Duplicate ownership source '+s.id);
 sourceMap.set(s.id,s);
}
for(const c of ownershipClaims){
 if(claims.some(x=>x.id===c.id)||!ownershipSources.some(s=>s.id===c.sourceId))throw Error('Unreviewed ownership evidence '+c.id);
 claims.push(c);
}
for(const s of marketSources){
 if(sourceMap.has(s.id)||s.accessMethod!=='original-bytes'||s.rights!=='link-only'||!s.sha256.match(/^[a-f0-9]{64}$/))throw Error('Ineligible market source '+s.id);
 sourceMap.set(s.id,s);
}
for(const c of marketClaims){
 if(claims.some(x=>x.id===c.id)||!marketSources.some(s=>s.id===c.sourceId)||c.relatedKey||c.facilityClaimId)
   throw Error('Invalid market projection '+c.id);
 claims.push(c);
}
// Verify the immutable, reviewed #85 and #111 receipts; no original or Git network request during assembly.
function verifyUdiReceipt(pin,expected,publisher){
  const raw=readFileSync(pin.path);
  if(h(raw)!==pin.sha256)throw Error('AccessGUDID equipment receipt hash mismatch: '+pin.path);
  const original=JSON.parse(raw);
  if(original.publisher!==publisher||original.jurisdiction!=='US'||
     original.records.length!==Object.keys(expected).length)
    throw Error('Unexpected AccessGUDID equipment cohort');
  const reviewed=Object.fromEntries(original.records.map(({identity:i,captures})=>{
    if(captures.di.url!==udiUrl(i.primaryDi)||
       captures.record_key.url!==udiRecordKeyUrl(i.publicDeviceRecordKey)||
       captures.di.sha256!==captures.record_key.sha256||
       captures.di.bytes!==captures.record_key.bytes||i.catalogNumber!==null)
      throw Error('AccessGUDID equipment identity/capture mismatch');
    return [i.primaryDi,{di:i.primaryDi,b:i.brand,model:i.versionModelNumber,catalog:i.catalogNumber,
      labeler:i.reportedLabeler,agency:i.issuingAgency,recordKey:i.publicDeviceRecordKey,
      recordPublished:i.devicePublishDate,publicVersionDate:i.publicVersionDate,
      publicVersionNumber:i.publicVersionNumber,retrievedAt:original.capturedOnUtc,sha256:captures.di.sha256}];
  }));
  if(!sameProjection(expected,reviewed))throw Error('AccessGUDID equipment projection drift');
}
verifyUdiReceipt(equipmentReceiptPin,accessGudiDEquipment,udiPublisher);
verifyUdiReceipt(equipmentOptionReceiptPin,accessGudiDOptions,'National Library of Medicine (AccessGUDID), FDA GUDID data');
if(new Set(udiRecords.map(r=>r.di)).size!==udiRecords.length||
   new Set(udiRecords.map(r=>r.recordKey)).size!==udiRecords.length)
  throw Error('Duplicate AccessGUDID primary DI or public record key');
for (const row of udiRecords){
  const source=udiSource(row),claim=udiClaim(row);
  if(sourceMap.has(source.id)||claims.some(c=>c.id===claim.id))throw Error('Duplicate AccessGUDID record '+claim.id);
  sourceMap.set(source.id,source);
  claims.push(claim);
}
if(sourceMap.has(decisionSource.id)||decisionSource.accessMethod!=='original-bytes'||decisionSource.rights!=='link-only'||!/^[a-f0-9]{64}$/.test(decisionSource.sha256))throw Error('Ineligible FDA decision source');
sourceMap.set(decisionSource.id,decisionSource);
for(const row of decisionRows){
 const claim=decisionClaim(row);
 if(claims.some(c=>c.id===claim.id||c.originalId===claim.originalId))throw Error('Duplicate FDA decision '+claim.id);
 claims.push(claim);
}
const catalogue2025=sourceMap.get(orderCatalogueSource2025.id);
if(sourceMap.has(orderCatalogueSource2024.id)||catalogue2025?.url!==orderCatalogueSource2025.url||
   catalogue2025.sha256!==orderCatalogueSource2025.sha256||orderCatalogueClaims.length!==44)
  throw Error('Inconsistent exact order catalogue source');
sourceMap.set(orderCatalogueSource2024.id,orderCatalogueSource2024);
for(const row of orderCatalogueClaims){
  if(claims.some(c=>c.id===row.id||(c.catalogueScope&&c.sourceId===row.sourceId&&c.relatedKey===row.relatedKey)))
    throw Error('Duplicate catalogue edition/REF '+row.id);
  claims.push(row);
}
if(sourceMap.has(insertSource.id))throw Error('Duplicate Vietnam insert source');
sourceMap.set(insertSource.id,insertSource);
for(const row of insertRows){
  const claim=insertClaim(row);
  if(claims.some(c=>c.id===claim.id)||!claims.some(c=>c.catalogueScope&&c.relatedKey===row.ref))
    throw Error('No distinct matched catalogue identifier for indexed insert '+row.ref);
  claims.push(claim);
}
// Previously captured original responses, not new acquisition by release assembly.
if(h(readFileSync(mdallProjectionPin.path))!==mdallProjectionPin.sha256||
   mdallReceiptPins.some(pin=>h(readFileSync(pin.path))!==pin.sha256))throw Error('MDALL reviewed projection or receipt changed');
for(const source of mdallSources){
  if(sourceMap.has(source.id)||[...sourceMap.values()].some(s=>s.url===source.url&&s.sha256===source.sha256))
    throw Error('Duplicate MDALL source '+source.id);
  sourceMap.set(source.id,source);
}
for(const row of mdallClaims){
  if(claims.some(c=>c.id===row.id||c.grain===row.grain&&c.originalId===row.originalId)||
     !mdallSources.some(s=>s.id===row.sourceId))throw Error('Duplicate or unpinned MDALL pair '+row.id);
  claims.push(row);
}
const sources=[...sourceMap.values()];
const refusalArchives=g.import_refusals.archives;
const shipmentPeriods=g.shipment_details.periods;
const tradeCoverage={
 refusalGroupsAttempted:refusalArchives.length,
 refusalGroupsReplayed:refusalArchives.filter(a=>a.status==='independent_original_replay').length,
 refusalMissing:refusalArchives.filter(a=>a.status!=='independent_original_replay').map(a=>a.period),
 shipmentMonthsListed:shipmentPeriods.length,
 shipmentMonthsWithUpstreamReceipts:shipmentPeriods.filter(a=>a.status==='upstream_receipt_schema_checked').length,
 shipmentRowsInRelease:0,
 scopedRefusalReport:coverageFromReport
};
const coverage=baseline.coverage.map(x=>({
 ...x,
 status:claims.some(c=>c.topic===x.topic)?'pilot':'not_assessed',
 scope:({
  organization:'Pilot evidence: dated Stago Group ownership milestones, selected group affiliations, subsidiaries, acquisitions, a merger, a former name, market history and product-specific group roles. Not a full ownership, corporate or facility registry.',
  products:'Pilot evidence: 30 distinct references in 57 selected observations across four catalogue files plus eleven selected U.S. AccessGUDID identity records (four software records across two catalogue numbers and seven equipment records with no catalogue number in the source) and nine dated U.S. FDA decision records (one historical pilot and eight reviewed JPA records), three indexed Vietnam product inserts and twelve equipment licence–device observations from nine Health Canada parent licences. MDALL pairs are not current authorization and are not added to REF or device totals. Publication regions are not regulatory jurisdictions or evidence of local sale or authorization.',
  trade:'Two FDA refusal lines independently replayed from original archives. No Shipment Details observations or refusal rates are published.',
  partners:'No verified external partners are admitted yet. A role in a filing or distribution listing does not establish group affiliation or independence. Group roles are in Organization; roles with unverified affiliation remain in Product Passports or the Evidence Library.'
 })[x.topic]??x.scope
}));
const asOf=[baseline.asOf,...sources.map(s=>s.retrievedAt.slice(0,10))].sort().at(-1);
const release={...baseline,schemaVersion:'0.12',asOf,tradeCoverage,sources,claims,coverage,receipt:{sourceRecords:sources.length,downloaded:sources.filter(s=>s.accessMethod==='original-bytes').length,parsed:claims.length,rejected:0,published:claims.length,command:'node scripts/build-integrated-pilot.mjs'},inputs:[...Object.values(manifest),...udiReceiptPins,...mdallReceiptPins]};
release.releaseId='integrated-'+release.asOf+'-'+h(JSON.stringify(release)).slice(0,12);
writeFileSync(ref,JSON.stringify(release,null,2)+'\n');
console.log(release.releaseId,release.receipt);
