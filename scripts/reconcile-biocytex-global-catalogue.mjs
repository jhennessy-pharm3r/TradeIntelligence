import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import {fileURLToPath} from 'node:url';
export function reconcile(seed,brand,global,vn){
 const obs=new Map(brand.observations.map(o=>[o.reference,o]));
 if(obs.size!==91||brand.matchedReferences!==91||global.status!=="verified_seed_witnesses"||global.sha256!==seed.globalSource.sha256||brand.sha256!==seed.brandSource.sha256)throw Error("source gate");
 const codePage=new Set(global.pageWitnesses.map(w=>w.ref+"|"+w.pageIndex));
 const norm=s=>String(s??"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 const seen=new Set(),stagoSeen=new Set(),rev=new Map(),out=[];
 for(const pair of seed.pairs){
  if(seen.has(pair.brandRef)||stagoSeen.has(pair.stagoRef)||!obs.has(pair.brandRef)||!pair.pages.length||pair.pages.some(p=>!codePage.has(pair.stagoRef+"|"+p)))throw Error("invalid/duplicate bridge witness "+pair.brandRef);
  seen.add(pair.brandRef);stagoSeen.add(pair.stagoRef);
  const dual=vn.rows.filter(r=>norm(r.manufacturer)==="BIOCYTEX"&&r.manufacturerRef===pair.brandRef&&r.stagoRef===pair.stagoRef).map(r=>({page:r.page,row:r.row,status:"held_indexed_dual_code_witness_original_unavailable"}));
  let kind="held_name_candidate";
  if(pair.kind==="antibody_target_clone_form_candidate"){
   const a=norm(pair.stagoClone),b=norm(pair.brandClone);
   kind=!b?"held_missing_brand_clone":a===b?"held_exact_normalized_clone_form":pair.brandClone.includes("/")?"held_multiple_clone_notation":pair.brandClone.includes("(")&&norm(pair.brandClone.split("(")[1])===a?"held_explicit_clone_alias_candidate":"held_clone_string_difference";
  }
  const edge={...pair,disposition:kind,brandLocators:obs.get(pair.brandRef).locators,dualCodeWitnesses:dual,publicationStatus:"held",commercialIdentity:"unresolved"};
  out.push(edge);rev.set(pair.brandRef,edge);
 }
 const brandReverse=brand.observations.map(x=>({brandRef:x.reference,disposition:rev.has(x.reference)?rev.get(x.reference).disposition:"held_no_candidate_in_selected_visual_pages",stagoRef:rev.get(x.reference)?.stagoRef??null}));
 const summary={brandRefs:obs.size,globalVisualRefRows:out.length,kitCandidates:out.filter(x=>x.kind==="kit_name_candidate").length,antibodyCandidates:out.filter(x=>x.kind==="antibody_target_clone_form_candidate").length,brandWithCandidate:rev.size,brandWithoutCandidate:brandReverse.filter(x=>x.stagoRef===null).length,dualCodeWitnessPairs:out.filter(x=>x.dualCodeWitnesses.length).length,dispositions:Object.fromEntries([...new Set(out.map(x=>x.disposition))].sort().map(k=>[k,out.filter(x=>x.disposition===k).length])),admitted:0};
 if(summary.brandWithCandidate+summary.brandWithoutCandidate!==summary.brandRefs||summary.globalVisualRefRows!==summary.brandWithCandidate)throw Error("bidirectional parity");
 return {scope:"Two separate publisher REF namespaces; source witnesses and relationships only. All candidate relationships held, no exact SKU equivalence or current manufacturer, approval, sales, material or shipment inference.",summary,globalForward:out,brandReverse};
}
function readPinned(p,sha){const b=fs.readFileSync(p);if(crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')!==sha)throw Error('Blob mismatch '+p);return JSON.parse(b);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const seed=JSON.parse(fs.readFileSync(path.join(root,'docs/audits/biocytex-global-catalogue-bridge-seed-2026-12-04.json')));const b=readPinned(path.join(root,'docs/audits/stago-group-brand-catalogue-original-receipt-2026-12-04.json'),seed.brandSource.receiptBlob).sources.find(s=>s.id==='biocytex-en-catalogue');const v=readPinned(path.join(root,'docs/audits/stago-vietnam-authorization-seed-2026-12-04.json'),seed.vietnamSource.seedBlob);const g=readPinned(process.argv[2]??path.join(root,'docs/audits/stago-global-en-2024-original-receipt-2026-12-04.json'),seed.globalSource.receiptBlob);process.stdout.write(JSON.stringify(reconcile(seed,b,g,v),null,2)+'\n');}
