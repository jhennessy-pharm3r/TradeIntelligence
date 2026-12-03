import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';import {resolve} from 'node:path';import {fileURLToPath} from 'node:url';
export function reconcileCatalogue(master,hist,release,ca,specs,targets,pin){
 const check=(v,m)=>{if(!v)throw Error(m);};const src=new Map(release.sources.map(s=>[s.id,s]));
 const canonical=release.claims.filter(c=>c.catalogueScope).map(c=>{const s=src.get(c.sourceId);check(s?.accessMethod==='original-bytes'&&c.originalId===c.relatedKey,'Canonical catalogue scope invalid');return {id:c.id,kind:'canonical',ref:c.originalId,hash:s.sha256,name:c.catalogueScope.designation,pages:c.catalogueScope.pdfPages,route:'#/products?record='+c.id};});
 const checked=[...canonical,{id:'ca-catalogue-module:'+ca.row.referenceAsPrinted,kind:'supporting',ref:ca.row.referenceAsPrinted,hash:ca.source.sha256,name:ca.row.designationAsPrinted,pages:[ca.row.physicalPdfPage],route:'#/products?q='+ca.row.referenceAsPrinted}];
 const targetMap=new Map();for(const c of checked){const k=JSON.stringify([c.hash,c.ref]);const a=targetMap.get(k)||[];a.push(c);targetMap.set(k,a);}
 const rows=[];const add=(x,i,kind,edition)=>{
  const ref=x.reference_number,hash=x.source_pdf_sha256,page=x.source_page,name=x.product_name;check(typeof ref==='string'&&ref&&/^[a-f0-9]{64}$/.test(hash)&&Number.isInteger(page)&&page>0&&typeof name==='string'&&name.trim(),'Invalid source row');
  const candidates=targetMap.get(JSON.stringify([hash,ref]))??[],exact=candidates.filter(c=>c.name===name&&c.pages.includes(page));check(exact.length<=1,'Ambiguous exact reader');
  const conflict=x.review_status==='name_conflict_review',target=exact[0]??null;
  const disposition=target?'matched-existing-exact-reader':candidates.length?'held-same-file-ref-different-label-or-page':conflict?'held-name-conflict-review':'held-original-row-review';
  rows.push({sourceKind:kind,sourceKey:kind+':'+String(i+1),sourceOrdinal:i+1,edition,reference:ref,sourcePdfHash:hash,reportedPage:page,sourceReviewStatus:x.review_status??null,disposition,reason:target?'Same exact source PDF digest, REF, full extracted label and checked page; not a cross-edition identity or material match.':candidates.length?'Same PDF hash and REF, but no exact full label/page tuple. Existing source evidence is context only.':conflict?'Upstream cross-edition or within-edition name conflict; no exact independent reader.':'Upstream extraction only; no exact checked reader. Original source-row review required.',target:target?{id:target.id,route:target.route,kind:target.kind}:null,contextOnly:target?[]:candidates.map(c=>({id:c.id,route:c.route}))});
 };
 const refs=new Set(master.products.map(x=>x.reference_number));check(refs.size===master.products.length&&refs.size===master.distinct_latest_reference_numbers,'Master grain mismatch');
 const masterDocs=new Map(master.sources.map(s=>[s.source_pdf_sha256,s]));
 master.products.forEach((x,i)=>{const d=masterDocs.get(x.source_pdf_sha256);check(d&&x.source_catalogue_url===d.source_url&&x.source_year===d.version&&x.source_page<=d.pages_scanned,'Master source pin mismatch');add(x,i,'us-master','us-'+x.source_year);});
 const editions=new Map(hist.editions.map(x=>[x.edition_id,x]));check(hist.records.length===hist.candidate_count,'History row count mismatch');
 const keys=new Set();for(const [i,x] of hist.records.entries()){const e=editions.get(x.edition_id);check(e&&x.source_pdf_sha256===e.source_pdf_sha256&&x.source_url===e.source_url,'History edition pin mismatch');const key=JSON.stringify([x.edition_id,x.reference_number,x.product_name,x.source_page]);check(!keys.has(key),'Duplicate historical key');keys.add(key);add(x,i,'history',x.edition_id);}
 const summarize=(a)=>({rows:a.length,exact:a.filter(x=>x.disposition==='matched-existing-exact-reader').length,contextOnly:a.filter(x=>x.disposition==='held-same-file-ref-different-label-or-page').length,held:a.filter(x=>!x.target).length,upstreamNameConflicts:a.filter(x=>x.sourceReviewStatus==='name_conflict_review').length});
 const masterRows=rows.filter(x=>x.sourceKind==='us-master'),historicalRows=rows.filter(x=>x.sourceKind==='history');const counts={usMaster:summarize(masterRows),history:summarize(historicalRows),historyEditions:hist.editions.map(e=>{const subset=historicalRows.filter(x=>x.edition===e.edition_id);check(subset.length===e.candidate_count,'Edition count mismatch');return {edition:e.edition_id,reportedPageCount:e.source_pages,reportedLocatorBeyondPageCount:subset.filter(x=>x.reportedPage>e.source_pages).length,...summarize(subset)};})};
 check(counts.history.upstreamNameConflicts===hist.by_status.name_conflict_review,'Upstream name conflict mismatch');
 const scope='Fixed pinned source inventory versus existing checked original catalogue readers. Same REF across editions is not product identity. Exact matching requires PDF hash, REF, full label and checked physical page. Other rows remain held; reported source-page markers can exceed upstream edition page totals and are not treated as verified physical pages. No product availability, market authorization, formulation or shipment inference.';
 const provenance={upstreamCommit:pin,sources:specs,targets};
 return {ledger:{schemaVersion:1,provenance,scope,counts,rows},summary:{schemaVersion:1,provenance,scope,counts}};
}
const root=new URL('../',import.meta.url),specs=[
  {
    "path": "data/stago/catalogues/product_master.json",
    "blob": "a8e6593f100ab98682fedbb957491dc71cd5c254"
  },
  {
    "path": "data/regulated/stago_catalogue_history.json",
    "blob": "813fd1626b20fa71af010b047fbc609e405ac0bc"
  }
]
,targets=[
  {
    "path": "public/data/release.json",
    "blob": "45d407b4fdaa1a9570653c8a5ff41c1a4aa0eee9"
  },
  {
    "path": "lanes/d-i-ca-catalogue-module/receipt.json",
    "blob": "d30f714901bd0b24c65b30ae8891fdac5d92cdc8"
  }
]
,pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');const read=p=>JSON.parse(readFileSync(new URL(p,root)));
export async function replay(){const a=await Promise.all(specs.map(async s=>{const res=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+pin+'/'+s.path);assert(res.ok,'Upstream unavailable');const b=Buffer.from(await res.arrayBuffer());assert.equal(blob(b),s.blob,'Upstream pin mismatch');return JSON.parse(b);}));const t=targets.map(s=>{const b=readFileSync(new URL(s.path,root));assert.equal(blob(b),s.blob,'Checked source reader changed');return JSON.parse(b);});const x=reconcileCatalogue(...a,...t,specs,targets,pin);assert.deepEqual(x.ledger,read('docs/parity/stago-catalogue-reconciliation.json'));assert.deepEqual(x.summary,read('src/stago-catalogue-coverage.runtime.json'));console.log('STAGO CATALOGUE COVERAGE VERIFIED',JSON.stringify(x.summary.counts));}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await replay();
