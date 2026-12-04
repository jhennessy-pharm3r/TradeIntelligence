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
export function reconcile(seed,d){
 const norm=v=>typeof v==="string"?v.trim().replace(/\s+/g," ").toUpperCase():"";
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const rows=seed.rows;
 const refs=new Map(),locs=new Set(),edges=[],reverse={};
 for(const row of rows){
  if(typeof row.ref!=="string"||!row.ref.trim()||!seed.sources.some(s=>s.edition===row.edition&&Number.isInteger(row.pageIndex)&&row.pageIndex>=0&&row.pageIndex<s.pages))throw Error("invalid source observation");
  const id=[row.edition,row.pageIndex,row.ref,row.kind].join("|");
  if(locs.has(id))throw Error("duplicate source observation "+id);
  locs.add(id);
  const key=row.namespace+"|"+norm(row.ref);if(!refs.has(key))refs.set(key,{key,namespace:row.namespace,ref:norm(row.ref),observations:[],edges:[]});
  refs.get(key).observations.push(id);
 }
 const add=(entry,cohort,i,field)=>{const edge={refKey:entry.key,source:cohort+":"+(i+1),field};entry.edges.push(edge);edges.push(edge);reverse[edge.source]=(reverse[edge.source]??0)+1};
 for(const entry of refs.values()){
  for(const k of ["current","history"])d[k].forEach((r,i)=>{if(norm(r.reference_number)===entry.ref)add(entry,k,i,"reference_number")});
  d.udi.forEach((r,i)=>{for(const field of ["catalog_number","version_model_number"])if(norm(r[field])===entry.ref)add(entry,"udi",i,field)});
  const p=new RegExp("(^|[^A-Z0-9-])"+esc(entry.ref)+"($|[^A-Z0-9-])","i");
  d.listing.forEach((r,i)=>{if(p.test(norm(r.proprietary_name)))add(entry,"listing",i,"literal_name_token")});
 }
 const groups=[...refs.values()].map(x=>({...x,disposition:x.edges.length?"held_literal_candidates":"held_no_literal_candidate"})).sort((a,b)=>a.key.localeCompare(b.key));
 const reverseRows=Object.fromEntries(Object.entries(d).map(([k,a])=>[k,a.map((_,i)=>({ordinal:i+1,edges:reverse[k+":"+(i+1)]??0}))]));
 const summary={pageObservations:rows.length,distinctScopedRefs:groups.length,englishRefs:new Set(rows.filter(x=>x.edition==="en-2024").map(x=>x.ref)).size,spanishWitnessedRefs:new Set(rows.filter(x=>x.edition==="es-2024").map(x=>x.ref)).size,bothEditionRefs:groups.filter(g=>g.observations.some(x=>x.startsWith("en-"))&&g.observations.some(x=>x.startsWith("es-"))).length,matchedRefs:groups.filter(g=>g.edges.length).length,unmatchedRefs:groups.filter(g=>!g.edges.length).length,cohorts:Object.fromEntries(Object.entries(reverseRows).map(([k,a])=>[k,{rows:a.length,matchedRows:a.filter(x=>x.edges).length,edges:edges.filter(e=>e.source.startsWith(k+":")).length}]))};
 if(edges.length!==groups.reduce((a,g)=>a+g.edges.length,0)||edges.length!==Object.values(reverseRows).flat().reduce((a,g)=>a+g.edges,0))throw Error("reverse parity");
 return {scope:"Held exact identifier candidates only; no cross-namespace identity, ownership, manufacture, market status or shipment inference.",summary,groups,reverseRows,conflicts:seed.conflicts};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
const root=process.argv[2];if(!root)throw Error('Usage: node scripts/reconcile-tcoag-catalogue-editions.mjs /path/to/pinned/ImportDemo');const d=Object.fromEntries(Object.entries(PINS).map(([k,[p,sha,key]])=>{const bytes=fs.readFileSync(path.join(root,p));const digest=crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');if(digest!==sha)throw Error('Blob mismatch '+p);return [k,JSON.parse(bytes)[key]]}));const seed=JSON.parse(fs.readFileSync(new URL('../docs/audits/tcoag-catalogue-editions-seed-2026-12-04.json',import.meta.url)));process.stdout.write(JSON.stringify(reconcile(seed,d),null,2)+'\n');}
