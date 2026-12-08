import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {buildRuntimeInventory} from './runtime-input-inventory.mjs';
import {assertAssetInventory,MARKET_FREE_PROFILE} from './asset-profiles.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const registryPath='docs/audits/trade-semantic-owner-registry.json';
const digest=b=>createHash('sha256').update(b).digest('hex');
const same=(x,y)=>assert.deepEqual(x,y);
const sorted=x=>[...x].sort();
const int=x=>Number.isSafeInteger(x)&&x>=0;
const text=x=>typeof x==='string'&&x.trim().length>0;
const sum=(xs,f)=>xs.reduce((a,x)=>a+f(x),0);
const distinct=(rows,key,label)=>{
  const n=new Set(rows.map(row=>key(row))).size;
  assert.equal(n,rows.length,'Duplicate '+label+' key');
  return n;
};
const byCode=keys=>r=>JSON.stringify(keys.map(k=>r[k]));
const hashPattern=/^[0-9a-f]{64}$/;
const expectedDatasets={
  'uk-hmrc-named-trader':['company-trade-supporting','exact-hmrc-trader-archive-replay',['namedTrader','role','dataMonth','commodityCode'],'outside-listed-months-or-no-exact-listing-is-not-zero-trade'],
  'ca-cid-major-importer-listings':['company-trade-supporting','exact-original-listing-replay',['dataYear','reportGrain','resourceId','worksheet','logicalRow'],'unavailable-original-is-not-zero'],
  'stago-fda-archive-history':['company-trade','reviewed-upstream-aggregate',['archiveMonth','manufacturerFei','reportedOrigin','fdaCode','disposition'],'unknown-period-is-not-zero'],
  'fda-shipment-receipt-coverage':['trade-source-coverage','publisher-inventory-and-reviewed-upstream-receipts',['publisher','archiveMonth','inventoryVintage'],'missing-receipt-is-not-zero-activity'],
  'canonical-trade-refusals':['canonical-evidence','canonical-release-evidence',['claimId'],'outside-release-is-not-zero'],
  'fda-refusal-original-audit':['trade-source-coverage','bounded-original-replay-receipts',['archiveGroup','year','roleScope'],'unavailable-group-is-not-zero'],
  'fda-germany-legacy-refusal-audit':['trade-source-coverage','bounded-public-report-audit',['reportedCountry','period','reportVintage','scope'],'unavailable-original-is-not-zero'],
  'market-fda-import-shards':['market-intelligence','reviewed-upstream-aggregate',['archiveMonth','manufacturerFei','fdaCode','reportedOrigin','disposition','sourceWeek'],'excluded-industry-is-not-zero-company-imports'],
  'ndc-review-directory':['drug-registry','reviewed-upstream-registry',['productNdc'],'outside-candidate-population-is-not-zero'],
  'tariff-catalogue':['tariff-reference','reviewed-upstream-reference',['edition','code'],'missing-code-is-not-zero-duty'],
  'usitc-historical-reference':['tariff-reference','bounded-original-reference-projection',['edition','code'],'missing-value-is-not-zero-duty'],
  'census-ft900-issues':['national-statistics','bounded-original-national-context',['statisticalMonth','releaseDate','series'],'missing-value-is-not-zero'],
  'eurostat-equipment':['national-statistics','bounded-original-national-context',['reporter','partner','flow','statisticalYear','productCode','unit'],'missing-value-is-not-zero'],
  'cimt-equipment':['national-statistics','bounded-original-national-context',['reportedOrigin','month','productCode'],'null-month-prohibits-annual-total'],
};
const canadaCidOperations={
  'HS6':['canada.cid_national_hs6','count-national-hs6-source-listings'],
  'HS10':['canada.cid_national_hs10','count-national-hs10-source-listings'],
  'HS6 by reported origin':['canada.cid_hs6_reported_origin','count-hs6-by-origin-source-listings'],
  'By reported country':['canada.cid_by_country','count-all-category-country-listings'],
  'By listed city':['canada.cid_by_city','count-listed-city-source-listings'],
};
const expectedMetricOperation={
  'uk.hmrc_import_listings':['uk-hmrc-named-trader','count-uk-import-month-category-listings'],
  'uk.hmrc_export_listings':['uk-hmrc-named-trader','count-uk-export-month-category-listings'],
  'uk.hmrc_import_months_reviewed':['uk-hmrc-named-trader','count-reviewed-uk-import-months'],
  'uk.hmrc_export_months_reviewed':['uk-hmrc-named-trader','count-reviewed-uk-export-months'],
  'uk.hmrc_partial_archive_months':['uk-hmrc-named-trader','count-partial-uk-direction-months'],
  'uk.hmrc_exact_month_labels':['uk-hmrc-named-trader','count-exact-uk-month-category-labels'],
  ...Object.fromEntries(Object.values(canadaCidOperations).map(([id,op])=>[id,['ca-cid-major-importer-listings',op]])),
  'canada.cid_usable_report_cells':['ca-cid-major-importer-listings','count-available-year-grain'],
  'canada.cid_exact_annual_labels':['ca-cid-major-importer-listings','count-available-exact-dictionary-labels'],
  'canada.cid_missing_annual_labels':['ca-cid-major-importer-listings','count-unavailable-exact-dictionary-labels'],
  'historical.group_rows':['stago-fda-archive-history','count-distinct-group-key'],
  'historical.manufacturer_feis':['stago-fda-archive-history','count-distinct-manufacturer-fei'],
  'historical.exact_occurrences':['stago-fda-archive-history','sum-group-row-weight'],
  'coverage.publisher_months':['fda-shipment-receipt-coverage','count-distinct-current-inventory-month'],
  'coverage.pinned_whole_zip_months':['fda-shipment-receipt-coverage','count-distinct-pinned-whole-zip-month'],
  'coverage.older_pinned_listed_months':['fda-shipment-receipt-coverage','count-distinct-pinned-inventory-month'],
  'canonical.trade_findings':['canonical-trade-refusals','count-distinct-canonical-trade-claim'],
  'refusal.replayed_archive_groups':['fda-refusal-original-audit','count-distinct-replay-receipt'],
  'refusal.de_month_windows':['fda-germany-legacy-refusal-audit','count-audited-de-country-month'],
  'market.group_rows':['market-fda-import-shards','count-distinct-market-intersection'],
  'market.line_occurrences':['market-fda-import-shards','sum-market-group-row-weight'],
  'registry.ndc_products':['ndc-review-directory','count-distinct-product-ndc'],
  'tariff.catalogue_entries':['tariff-catalogue','count-distinct-edition-code'],
  'tariff.usitc_edition_rows':['usitc-historical-reference','count-distinct-archived-edition-code'],
  'national.ft900_issues':['census-ft900-issues','count-distinct-statistical-month-release'],
  'national.eurostat_rows':['eurostat-equipment','count-distinct-year-code'],
  'national.cimt_month_slots':['cimt-equipment','count-distinct-origin-month-code'],
  'national.cimt_observed_month_slots':['cimt-equipment','count-non-null-origin-month-code'],
};

export const readRegistry=(directory=root)=>JSON.parse(readFileSync(join(directory,registryPath)));
export function validateBindings(doc,{directory=root,inventory=buildRuntimeInventory(directory),generatedDir}={}){
  assert.equal(doc.schemaVersion,1);
  assert(Array.isArray(doc.datasets)&&doc.datasets.length===Object.keys(expectedDatasets).length,'Dataset population mismatch');
  const datasetIds=new Set(),paths=new Set(),metricIds=new Set(),documents=new Map();
  const fileRead=(p)=>readFileSync(join(directory,p));
  const inputIndex=new Map(inventory.inputs.map(x=>[x.path,x]));
  const projectionIndex=new Map(inventory.publicProjections.map(x=>[x.path,x]));
  const retiredIndex=new Map(inventory.retiredPublicProjections.map(x=>[x.path,x]));
  const candidates=Object.keys(inventory.routeInputs);
  const generatedManifest=generatedDir?JSON.parse(readFileSync(join(generatedDir,'build-manifest.json'))):null;
  const marketFreeBuild=generatedManifest?.assetProfile===MARKET_FREE_PROFILE;
  if(marketFreeBuild)assertAssetInventory(Object.keys(generatedManifest.assets),MARKET_FREE_PROFILE);
  let checkedBytes=0,generatedAwaitingBuild=0,retiredInputs=0;
  for(const ds of doc.datasets){
    assert(!datasetIds.has(ds.id),'Duplicate semantic dataset '+ds.id); datasetIds.add(ds.id);
    same([ds.ownerDomain,ds.tier,ds.grainKey,ds.unknownPolicy],expectedDatasets[ds.id]);
    assert(text(ds.dateSemantics)&&text(ds.filterSemantics),'Missing date/filter semantics');
    assert(candidates.includes(ds.primaryView),'Unrecognized owning view '+ds.primaryView);
    const retired=['market-fda-import-shards','ndc-review-directory','tariff-catalogue','usitc-historical-reference','census-ft900-issues','eurostat-equipment','cimt-equipment'].includes(ds.id);
    assert.equal(ds.publicationScope,retired?'retired-research':'active-runtime','Wrong publication scope '+ds.id);
    if(retired){
      assert(!inventory.runtimeReachable.includes(ds.primaryComponent),'Retired component reachable '+ds.primaryComponent);
      if(ds.primaryView!=='#/trade')assert(inventory.routeInputs[ds.primaryView].roots.includes('src/RetiredMarketView.tsx'),'Missing retired route '+ds.primaryView);
      else assert(!inventory.routeInputs[ds.primaryView].reachable.includes(ds.primaryComponent),'Detached national panel still in trade route');
      assert.equal(ds.selectedSecondaryComponents.length,0,'Retired secondary component');
    }else{
      assert(inventory.routeInputs[ds.primaryView].reachable.includes(ds.primaryComponent),'Owning component outside route '+ds.primaryComponent);
      for(const c of ds.selectedSecondaryComponents)assert(inventory.runtimeReachable.includes(c),'Unreachable secondary component '+c);
    }
    assert(ds.inputs.length>0&&ds.metrics.length>0,'Missing physical/metric ownership');
    const inputs=[];
    for(const input of ds.inputs){
      const {path,kind,directConsumers,projectionSha256}=input;
      assert(!paths.has(path),'Duplicate owner for input '+path); paths.add(path);
      assert(hashPattern.test(projectionSha256),'Invalid projection receipt '+path);
      assert(Array.isArray(directConsumers)&&directConsumers.length>0,'Missing direct consumer '+path);
      if(kind==='generated-public-shard'||kind==='tracked-public-fetch'){
        const g=(retired?retiredIndex:projectionIndex).get(path);
        if(retired){
          assert(!projectionIndex.has(path),'Retired public projection still active '+path);
          assert.equal(kind,'generated-public-shard');
          retiredInputs++;
        }
        assert(g&&g.tracked===(kind==='tracked-public-fetch')&&g.producerTracked&&g.consumerFilesTracked,'Unrecognized public projection '+path);
        same([g.producer,g.consumers],[input.producer,directConsumers]);
        assert(directConsumers.includes(ds.primaryComponent)||kind==='tracked-public-fetch','Public data consumed by wrong view');
        const publicFile=path.slice('public/'.length);
        if(kind==='tracked-public-fetch'){
          assert(directConsumers.some(c=>fileRead(c).toString().includes(publicFile)),'Tracked fetch missing from declared consumer');
        }else{
          const [consumer]=directConsumers, readDynamic=path.match(/^public\/data\/market-\d{4}-\d{2}\.json$/);
          const source=fileRead(consumer).toString();
          assert(readDynamic?source.includes('meta.file')&&source.includes('meta.sha256'):source.includes(publicFile.split('/').at(-1)),'Generated lookup missing from declared consumer');
          if(retired&&marketFreeBuild){
            assert(!Object.hasOwn(generatedManifest.assets,publicFile)&&!existsSync(join(generatedDir,publicFile)),'Retired public projection still packaged '+path);
            generatedAwaitingBuild++; continue;
          }
          if(!generatedDir){ generatedAwaitingBuild++; continue; }
        }
      }else{
        assert.equal(kind,'tracked-projection');
        const m=inputIndex.get(path);
        assert(m&&m.reachableFromMain===!retired,'Wrong input runtime scope '+path);
        if(retired)retiredInputs++;
        same(directConsumers,m.directConsumers);
        assert(directConsumers.every(c=>inventory.runtimeReachable.includes(c)===!retired),'Wrong direct consumer runtime scope '+path);
        const componentModule=inventory.modules.find(m=>m.path===ds.primaryComponent);
        // The direct importer can be a typed adapter beneath the primary component.
        const reach=new Set(),work=[componentModule.path],moduleIndex=new Map(inventory.modules.map(m=>[m.path,m]));
        while(work.length){
          const part=work.pop();if(reach.has(part))continue;reach.add(part);
          for(const e of moduleIndex.get(part)?.imports??[])if(e.target&&!e.typeOnly)work.push(e.target);
        }
        assert(reach.has(path),'Owning component does not reach tracked input '+path);
      }
      const bytes=kind==='generated-public-shard'?readFileSync(join(generatedDir,path.slice('public/'.length))):fileRead(path);
      if(kind==='generated-public-shard')same(generatedManifest.assets[path.slice('public/'.length)],{sha256:projectionSha256,bytes:bytes.length});
      assert.equal(digest(bytes),projectionSha256,'Projection receipt mismatch '+path);
      checkedBytes++;
      inputs.push({path,sha256:projectionSha256,document:JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes)});
    }
    documents.set(ds.id,inputs);
    for(const metric of ds.metrics){
      assert(!metricIds.has(metric.id),'Duplicate metric owner '+metric.id); metricIds.add(metric.id);
      same([ds.id,metric.operation],expectedMetricOperation[metric.id]);
      assert(text(metric.unit)&&int(metric.expected),'Invalid metric receipt '+metric.id);
    }
  }
  assert.equal(paths.size,26,'Reviewed input scope changed');
  same(sorted(datasetIds),sorted(Object.keys(expectedDatasets)));
  same(sorted(metricIds),sorted(Object.keys(expectedMetricOperation)));
  assert.equal(retiredInputs,12,'Retired projection scope changed');
  return {documents,checkedBytes,generatedAwaitingBuild,retiredInputs};
}

export function measure(documents){
  const docs=id=>documents.get(id).map(x=>x.document),one=id=>docs(id)[0];
  const output={};
  const [hmrc,hmrcControl]=docs('uk-hmrc-named-trader');
  const hmrcWanted=new Set(hmrc.flatMap(c=>c.rows.map(([code])=>c.month+':'+code)));
  const hmrcLabels=hmrcControl.months.flatMap(([m,,,v])=>v.map(([code,id,line])=>[m+':'+code,id,line]));
  assert.equal(distinct(hmrcLabels,r=>r[0],'UK same-month category label'),hmrcWanted.size);
  assert(hmrcLabels.every(([k,id,line])=>hmrcWanted.has(k)&&text(hmrcControl.labels[id])&&int(line)&&line>=2),
    'Unknown UK category label or wrong-month sighting was promoted');
  output['uk.hmrc_exact_month_labels']=hmrcLabels.length;
  const ukMonthKey=c=>JSON.stringify([c.role,c.month]);
  assert.equal(distinct(hmrc,ukMonthKey,'UK trader direction/month'),258);
  same(hmrc.filter(c=>c.partial).map(c=>[c.role,c.month]),[['import','201712']]);
  output['uk.hmrc_partial_archive_months']=hmrc.filter(c=>c.partial).length;
  for(const dir of ['import','export']){
    const selection=hmrc.filter(c=>c.role===dir);
    output['uk.hmrc_'+dir+'_months_reviewed']=selection.length;
    const rows=selection.flatMap(c=>c.rows.map(([code])=>[c.month,code]));
    output['uk.hmrc_'+dir+'_listings']=distinct(rows,JSON.stringify,'UK '+dir+' source month/code');
  }
  const [canadianListings,dictionaries]=docs('ca-cid-major-importer-listings');
  const wantedLabels=new Set(canadianListings.flatMap(c=>c.rows.flatMap(([code])=>code?[c.year+':'+code.length+':'+code]:[])));
  const labelled=dictionaries.flatMap(([year,width,,,,entries])=>entries.map(([code,label])=>[year+':'+width+':'+code,label]));
  assert.equal(distinct(labelled,r=>r[0],'Canadian annual category label'),wantedLabels.size);
  assert(labelled.every(([key])=>wantedLabels.has(key)),'Unknown Canadian category label was promoted');
  output['canada.cid_exact_annual_labels']=labelled.filter(([,label])=>text(label)).length;
  output['canada.cid_missing_annual_labels']=labelled.filter(([,label])=>label===null).length;
  assert.equal(distinct(canadianListings,byCode(['year','grain']),'Canadian report year/grain'),65);
  same(canadianListings.filter(c=>!c.available).map(c=>[c.year,c.grain,c.rows]),[[2022,'HS6 by reported origin',[]],[2015,'HS6',[]]]);
  output['canada.cid_usable_report_cells']=canadianListings.filter(c=>c.available).length;
  for(const [grain,[metric]] of Object.entries(canadaCidOperations)){
    const rows=canadianListings.filter(c=>c.grain===grain).flatMap(c=>c.rows.map(row=>[c.year,c.resource,row[5],row[6]]));
    output[metric]=distinct(rows,JSON.stringify,'Canadian '+grain+' listing locator');
  }
  const history=one('stago-fda-archive-history');
  assert.equal(history.tier,'reviewed-upstream');
  output['historical.group_rows']=distinct(history.rows,r=>JSON.stringify(r.slice(0,5)),'Stago group');
  output['historical.manufacturer_feis']=new Set(history.rows.map(r=>r[1])).size;
  const groupedMonths=new Map();
  for(const [month,,,,,weight] of history.rows){
    assert(int(weight)&&weight>0,'Nonpositive/noninteger history weight');
    groupedMonths.set(month,(groupedMonths.get(month)??0)+weight);
  }
  output['historical.exact_occurrences']=sum(history.rows,r=>r[5]);
  assert.equal(output['historical.exact_occurrences'],history.audit.exact);
  distinct(history.months,byCode(['month']),'history month');
  for(const m of history.months)assert.equal(groupedMonths.get(m.month)??0,m.exact,'Weighted per-month occurrence mismatch');
  assert([...groupedMonths.keys()].every(k=>history.months.some(m=>m.month===k)),'Unreceipted month in historical groups');
  const [calendar,publisher]=docs('fda-shipment-receipt-coverage');
  const actualUnknown=calendar.months.filter(r=>r.status==='unknown');
  assert(actualUnknown.every(r=>r.memberReceipts===null),'Unknown receipt must be null, not zero');
  same(sorted(actualUnknown.map(r=>r.month)),sorted(calendar.unknownMonths));
  same(sorted(history.unknown),sorted(calendar.unknownMonths));
  assert(!history.unknown.some(m=>groupedMonths.has(m)||history.months.some(x=>x.month===m)),'False history on unknown month');
  const oldKey=r=>r.month;
  output['coverage.older_pinned_listed_months']=distinct(calendar.months,oldKey,'older receipt inventory');
  output['coverage.pinned_whole_zip_months']=calendar.months.filter(r=>r.status==='upstream_zip_and_members').length;
  output['coverage.publisher_months']=distinct(publisher.listedMonths,k=>k,'publisher month');
  same(calendar.months.map(oldKey).filter(m=>!publisher.listedMonths.includes(m)),[]);
  same(publisher.listedMonths.filter(m=>!calendar.months.some(r=>r.month===m)),publisher.newlyListed);
  same(sorted([...calendar.unknownMonths,...publisher.newlyListed]),sorted(publisher.noPinnedWholeZipReceipt));
  same(calendar.months.filter(x=>x.status==='upstream_zip_and_members').map(oldKey),history.months.map(oldKey));
  assert.equal(output['coverage.pinned_whole_zip_months'],calendar.counts.upstreamWholeZipMonths);
  assert.equal(output['coverage.publisher_months']-publisher.noPinnedWholeZipReceipt.length,output['coverage.pinned_whole_zip_months']);

  const release=one('canonical-trade-refusals');
  output['canonical.trade_findings']=distinct(release.claims.filter(r=>r.topic==='trade'),byCode(['id']),'canonical Trade claim');
  const original=docs('fda-refusal-original-audit');
  for(const d of original)assert.equal(sum(d.years,x=>x.rows),d.rows,'Original refusal audit row reconciliation mismatch');
  output['refusal.replayed_archive_groups']=original.length;
  assert.equal(output['refusal.replayed_archive_groups'],release.tradeCoverage.refusalGroupsReplayed);
  const germany=docs('fda-germany-legacy-refusal-audit');
  assert(germany.every(d=>d.country==='DE'&&d.missingArchive.status===404&&sum(d.years,y=>y.months)===d.attempted),'Legacy country audit mismatch');
  distinct(germany.flatMap(x=>x.years),byCode(['year']),'Germany report year');
  output['refusal.de_month_windows']=sum(germany,d=>d.attempted);

  if(documents.get('market-fda-import-shards').length){
    const [index,...shards]=docs('market-fda-import-shards');
    const marketInputs=documents.get('market-fda-import-shards').slice(1);
    same(shards.map(d=>d.period),index.periods.map(d=>d.period));
    const shardRows=[];
    for(const [i,shard] of shards.entries()){
      const meta=index.periods[i], input=marketInputs[i];
      assert.equal(input.path,'public/data/'+meta.file,'Wrong market index shard path');
      assert.equal(meta.sha256,input.sha256,'Market index receipt disagrees with pinned shard bytes');
      assert(shard.rows.every(r=>r.length===6&&int(r[5])&&r[5]>0),'Invalid market weight');
      assert.equal(shard.rows.length,meta.groups);
      assert.equal(sum(shard.rows,r=>r[5]),meta.selectedRows);
      shardRows.push(...shard.rows.map(r=>[shard.period,...r]));
    }
    output['market.group_rows']=distinct(shardRows,r=>JSON.stringify(r.slice(0,6)),'market intersection');
    assert.equal(output['market.group_rows'],index.totals.groups);
    output['market.line_occurrences']=sum(shardRows,r=>r[6]);
    assert.equal(output['market.line_occurrences'],index.totals.selectedRows);
    const ndc=one('ndc-review-directory');
    assert.equal(ndc.tier,'reviewed-upstream-registry');
    output['registry.ndc_products']=distinct(ndc.rows,r=>r[0],'product NDC');
    assert.equal(output['registry.ndc_products'],ndc.counts.ndcProductNameMatched);
  }

  const tariffs=one('tariff-catalogue');
  output['tariff.catalogue_entries']=distinct(tariffs.rows,r=>JSON.stringify([tariffs.edition,r.code]),'tariff edition/code');
  const historicalTariffs=one('usitc-historical-reference');
  output['tariff.usitc_edition_rows']=distinct(historicalTariffs.editions.flatMap(e=>e.rows.map(r=>[e.id,r.htsus])),JSON.stringify,'USITC edition/code');
  assert.equal(output['tariff.usitc_edition_rows'],historicalTariffs.benchmark.all_edition_source_observations);

  const ft=docs('census-ft900-issues').flat();
  assert(ft.every(r=>r.item==='Medical equipment'&&r.unit==='millions of U.S. dollars'&&r.seasonallyAdjusted),'Wrong FT900 series/units');
  output['national.ft900_issues']=distinct(ft,byCode(['statisticalMonth','releaseDate','item']),'FT900 publication');
  output['national.eurostat_rows']=distinct(one('eurostat-equipment').observations,byCode(['statisticalYear','productCode']),'fixed Eurostat scope');
  const cimt=one('cimt-equipment');
  output['national.cimt_month_slots']=distinct(cimt.months,byCode(['reportedOrigin','month','productCode']),'CIMT monthly');
  output['national.cimt_observed_month_slots']=cimt.months.filter(r=>r.valueCad!==null).length;
  assert(cimt.months.every(r=>r.valueCad===null||int(r.valueCad)),'Invalid CIMT value');
  distinct(cimt.years,byCode(['reportedOrigin','year','productCode']),'CIMT annual');
  for(const year of cimt.years){
    const members=cimt.months.filter(m=>m.reportedOrigin===year.reportedOrigin&&m.productCode===year.productCode&&m.month.slice(0,4)===String(year.year));
    assert.equal(members.length,12,'CIMT fixed annual window incomplete');
    const observed=members.filter(m=>m.valueCad!==null);
    assert.equal(year.monthsObserved,observed.length);
    assert.equal(year.valueCad,observed.length===12?sum(observed,m=>m.valueCad):null,'CIMT partial annual value must remain null');
  }
  return output;
}

export function validateTradeRegistry(doc=readRegistry(), opts={}){
  const {documents,checkedBytes,generatedAwaitingBuild,retiredInputs}=validateBindings(doc,opts);
  const actual=measure(documents);
  const pending=new Set(['market.group_rows','market.line_occurrences','registry.ndc_products']);
  for(const ds of doc.datasets)for(const m of ds.metrics){
    if(generatedAwaitingBuild&&pending.has(m.id))continue;
    assert.equal(actual[m.id],m.expected,'Metric receipt mismatch '+m.id);
  }
  return {datasets:doc.datasets.length,declaredInputs:checkedBytes+generatedAwaitingBuild,checkedProjectionDigests:checkedBytes,
    generatedPendingLocalBuild:generatedAwaitingBuild,retiredResearchInputs:retiredInputs,checkedMetricReceipts:Object.keys(actual).length,metrics:actual};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const i=process.argv.indexOf('--generated-dir');
  if(i>=0)assert(process.argv[i+1],'Provide the local build output directory');
  console.log(JSON.stringify(validateTradeRegistry(readRegistry(),i>=0?{generatedDir:resolve(process.argv[i+1])}:{}),null,2));
}
