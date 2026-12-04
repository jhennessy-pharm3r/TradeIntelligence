import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
export const PINS={
  "current": [
    "data/stago/catalogues/product_master.json",
    "a8e6593f100ab98682fedbb957491dc71cd5c254",
    "products"
  ],
  "history": [
    "data/regulated/stago_catalogue_history.json",
    "813fd1626b20fa71af010b047fbc609e405ac0bc",
    "records"
  ],
  "udi": [
    "data/stago/udi/catalogue.json",
    "898478a0bdc1f3be8e65032d0774d90b9d8de1d4",
    "records"
  ],
  "listing": [
    "data/stago/regulatory/product_index.json",
    "fa7a9747698930aa17b4efb24705856e68a4de1a",
    "registered_products"
  ]
};
export function reconcile(seed, d){
 const literal=v=>typeof v==="string"?v.trim().toUpperCase():"";
 const rows=seed.rows,seen=new Set(),edges=[],refs=new Set(),bySource=new Map();
 const add=(row,cohort,ordinal,field,value)=>{const source=cohort+":"+ordinal;const target=`VN:${row.page}:${row.row}`;edges.push({target,source,field,value});bySource.set(source,(bySource.get(source)??0)+1);};
 for(const row of rows){
  const id=`${row.page}:${row.row}`;if(seen.has(id))throw Error("Duplicate source locator "+id);seen.add(id);
  if(row.stagoRef!==null&&(!/^\d{5}$/.test(row.stagoRef)||typeof row.stagoRef!=="string"))throw Error("Invalid Stago REF "+id);
  if(row.list===2&&(!row.manufacturer||!row.manufacturerRef))throw Error("Incomplete dual-reference row "+id);
  const ref=literal(row.stagoRef);
  if(ref){refs.add(ref);
   for(const cohort of ["current","history"])d[cohort].forEach((x,i)=>{if(literal(x.reference_number)===ref)add(row,cohort,i+1,"reference_number",ref);});
   d.udi.forEach((x,i)=>{for(const field of ["catalog_number","version_model_number"])if(literal(x[field])===ref)add(row,"udi",i+1,field,ref);});
   d.listing.forEach((x,i)=>{const values=[...String(x.proprietary_name??"").matchAll(/\((\d{5})\)/g)].map(m=>m[1]);if(values.includes(ref))add(row,"listing",i+1,"embedded_parenthetical_ref",ref);});
  }
  if(row.list===2&&literal(row.manufacturer)==="BIOCYTEX"){
    d.biocytex.forEach((x,i)=>{if(literal(x)===literal(row.manufacturerRef))add(row,"biocytex",i+1,"manufacturer_reference",literal(x));});
  }
 }
 const forward=rows.map(row=>{const id=`VN:${row.page}:${row.row}`;const links=edges.filter(e=>e.target===id);return {id,linkCount:links.length,disposition:row.stagoRef===null?"held_missing_ref":links.length?"held_literal_match":"held_no_literal_match"};});
 const reverse=Object.fromEntries(["current","history","udi","listing","biocytex"].map(k=>[k,d[k].map((_,i)=>({ordinal:i+1,linkCount:bySource.get(k+":"+(i+1))??0}))]));
 const summary={rows:rows.length,distinctStagoRefs:refs.size,missingRefRows:rows.filter(x=>x.stagoRef===null).length,dualReferenceRows:rows.filter(x=>x.list===2).length,reportedMultiPartyRows:rows.filter(x=>x.reportedManufacturingParties?.length>1).length,matchedRows:forward.filter(x=>x.linkCount).length,unmatchedRefRows:forward.filter(x=>x.disposition==="held_no_literal_match").length,cohorts:Object.fromEntries(Object.entries(reverse).map(([k,a])=>[k,{sourceRows:a.length,matchedSourceRows:a.filter(x=>x.linkCount).length,matchedVietnamRows:new Set(edges.filter(e=>e.source.startsWith(k+":")).map(e=>e.target)).size,edges:edges.filter(e=>e.source.startsWith(k+":")).length}]))};
 if(edges.length!==forward.reduce((a,b)=>a+b.linkCount,0)||edges.length!==Object.values(reverse).flat().reduce((a,b)=>a+b.linkCount,0))throw Error("Bidirectional mismatch");
 return {summary,forward,reverse,edges,scope:"Held literal candidate crosswalk; no product equivalence, ownership, active authorization, physical manufacture or shipment inference."};
}
const readPinned=(root,p,sha)=>{const bytes=fs.readFileSync(path.join(root,p));const digest=crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');if(digest!==sha)throw Error('Blob mismatch '+p);return JSON.parse(bytes);};
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const root=process.argv[2];if(!root)throw Error('Usage: node scripts/reconcile-stago-vietnam-authorization.mjs /path/to/pinned/ImportDemo');const d=Object.fromEntries(Object.entries(PINS).map(([k,[p,sha,key]])=>[k,readPinned(root,p,sha)[key]]));const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');d.biocytex=readPinned(repo,'docs/audits/stago-group-brand-catalogue-seed-2026-12-04.json','d92c039ae985bba229489f0f42eecf8b379dc4e8').sources.find(x=>x.id==='biocytex-en-catalogue').refs;const seed=JSON.parse(fs.readFileSync(path.join(repo,'docs/audits/stago-vietnam-authorization-seed-2026-12-04.json'),'utf8'));process.stdout.write(JSON.stringify(reconcile(seed,d),null,2)+'\n');}
