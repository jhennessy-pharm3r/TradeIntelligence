// Offline, read-only reconciliation. Public source facts remain subject to existing evidence gates.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
export const UPSTREAM = "ea81fd570c6f4cadd8531dc827f17dcda5f76f5b";
export const SOURCES = {
  "index": {
    "path": "data/stago/regulatory/product_index.json",
    "blob": "fa7a9747698930aa17b4efb24705856e68a4de1a"
  },
  "udi": {
    "path": "data/stago/udi/catalogue.json",
    "blob": "898478a0bdc1f3be8e65032d0774d90b9d8de1d4"
  },
  "catalogue": {
    "path": "data/stago/catalogues/product_master.json",
    "blob": "a8e6593f100ab98682fedbb957491dc71cd5c254"
  },
  "history": {
    "path": "data/regulated/stago_catalogue_history.json",
    "blob": "813fd1626b20fa71af010b047fbc609e405ac0bc"
  },
  "corporate": {
    "path": "data/stago/corporate_history.json",
    "blob": "1969efb8577989319e4d92ca01eee88d776168b5"
  },
  "facilities": {
    "path": "data/stago/facility_registry.json",
    "blob": "052586dcf01cafcd98b633f19fd85118e0169f7b"
  }
};
export function parseAnalystCsv(s){
  let rows=[],r=[],v="",quoted=false;
  s=s.replace(/^\uFEFF/,"");
  for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='"'){if(quoted&&s[i+1]==='"'){v+='"';i++;}else quoted=!quoted;}else if(!quoted&&(ch===","||ch==="\n")){r.push(v);v="";if(ch==="\n"){rows.push(r);r=[];}}else if(ch!=="\r")v+=ch;}
  if(quoted)throw Error("Unterminated CSV quotation");
  if(v||r.length){r.push(v);rows.push(r);}
  const [header,...body]=rows;const cols=["Company Name","Device Name (Product Code)","APPLICANT","KNUMBER"];
  if(!cols.every(k=>header.includes(k)))throw Error("Analyst CSV columns missing");
  return body.filter(x=>x.some(Boolean)).map((x,i)=>{if(x.length!==header.length)throw Error("Malformed CSV row "+(i+2));return {ordinal:i+1,company:x[header.indexOf(cols[0])],label:x[header.indexOf(cols[1])],applicant:x[header.indexOf(cols[2])],key:x[header.indexOf(cols[3])]};});
}
export function reconcileGroup(d, analyst=[]){
  const norm=x=>String(x??"").trim().toUpperCase(), label=x=>norm(x).normalize("NFKD").replace(/[®™]/g,"").replace(/[^A-Z0-9]/g,"");
  const valid=x=>/^(K\d{6}|DEN\d{6}|P\d{6}|H\d{6})$/.test(x);
  const distinct=x=>[...new Set(x)].sort();
  const apps=new Map(), issues=[], refs=new Map(), names=new Map();
  const need=k=>{if(!apps.has(k))apps.set(k,{application:k,decisions:[],listingOrdinals:[],udiOrdinals:[],analystOrdinals:[]});return apps.get(k)};
  const add=(k,type,ordinal)=>{k=norm(k);if(!k)return;if(!valid(k)){issues.push({type,ordinal,reason:"unrecognized application identifier"});return;}const a=need(k);if(!a[type].includes(ordinal))a[type].push(ordinal)};
  const decisions=d.index.direct_510k, listings=d.index.registered_products, udi=d.udi.records, current=d.catalogue.products, hist=d.history.records;
  decisions.forEach((r,i)=>add(r.k_number,"decisions",i+1));
  listings.forEach((r,i)=>{[r.k_number,r.pma_number].forEach(k=>add(k,"listingOrdinals",i+1));});
  udi.forEach((r,i)=>(r.premarket_submissions??[]).forEach(p=>add(p.submission_number,"udiOrdinals",i+1)));
  const publicKeys=new Set(apps.keys());
  analyst.forEach((r,i)=>add(r.key,"analystOrdinals",i+1));
  function idx(map,k,value){if(!k)return;const a=map.get(k)??[];a.push(value);map.set(k,a)}
  current.forEach((r,i)=>{idx(refs,norm(r.reference_number),{cohort:"current-us",ordinal:i+1});idx(names,label(r.product_name),{cohort:"current-us",ordinal:i+1})});
  hist.forEach((r,i)=>{idx(refs,norm(r.reference_number),{cohort:"historical",ordinal:i+1});idx(names,label(r.product_name),{cohort:"historical",ordinal:i+1})});
  const listingNames=new Map(),udiNames=new Map();
  listings.forEach((r,i)=>idx(listingNames,label(r.proprietary_name),i+1));
  udi.forEach((r,i)=>idx(udiNames,label(r.brand_name),i+1));
  const listingCandidates=listings.map((r,i)=>({ordinal:i+1,udiNameCandidates:udiNames.get(label(r.proprietary_name))??[],catalogueNameCandidates:names.get(label(r.proprietary_name))??[],embeddedRefCandidates:[...String(r.proprietary_name??"").matchAll(/\((\d{5})\)/g)].flatMap(m=>refs.get(m[1])??[])}));
  const udiCandidates=udi.map((r,i)=>({ordinal:i+1,listingNameCandidates:listingNames.get(label(r.brand_name))??[],catalogueNameCandidates:names.get(label(r.brand_name))??[],literalRefCandidates:refs.get(norm(r.catalog_number))??[],literalModelCandidates:refs.get(norm(r.version_model_number))??[]}));
  const catalogueCandidates=[...current.map((r,i)=>({cohort:"current-us",ordinal:i+1,r})),...hist.map((r,i)=>({cohort:"historical",ordinal:i+1,r}))].map(({cohort,ordinal,r})=>({cohort,ordinal,listingNameCandidates:listingNames.get(label(r.product_name))??[],udiNameCandidates:udiNames.get(label(r.product_name))??[]}));
  const publicRows=[...apps.values()].filter(a=>publicKeys.has(a.application)).map(({analystOrdinals,...x})=>x).sort((a,b)=>a.application.localeCompare(b.application));
  const allRows=[...apps.values()].sort((a,b)=>a.application.localeCompare(b.application));
  const count=(rows,f)=>rows.filter(f).length;
  const listedKeys=publicRows.filter(a=>a.listingOrdinals.length),udiKeys=publicRows.filter(a=>a.udiOrdinals.length);
  const summary={public:{applicationUnion:publicRows.length,decisionKeys:count(publicRows,a=>a.decisions.length),listingKeys:listedKeys.length,udiKeys:udiKeys.length,listingUdiOverlap:count(listedKeys,a=>a.udiOrdinals.length),missingDirectDecision:count(publicRows,a=>!a.decisions.length),listingRows:listings.length,listingRowsWithApplication:distinct(listedKeys.flatMap(a=>a.listingOrdinals)).length,udiRows:udi.length,udiRowsWithApplication:distinct(udiKeys.flatMap(a=>a.udiOrdinals)).length,currentCatalogueRows:current.length,historicalCatalogueRows:hist.length,listingUdiNormalizedNameCandidateRows:count(listingCandidates,x=>x.udiNameCandidates.length),listingCatalogueNormalizedNameCandidateRows:count(listingCandidates,x=>x.catalogueNameCandidates.length),udiCatalogueNormalizedNameCandidateRows:count(udiCandidates,x=>x.catalogueNameCandidates.length),udiCatalogueLiteralRefCandidateRows:count(udiCandidates,x=>x.literalRefCandidates.length),catalogueListingNormalizedNameCandidateRows:count(catalogueCandidates,x=>x.listingNameCandidates.length),catalogueUdiNormalizedNameCandidateRows:count(catalogueCandidates,x=>x.udiNameCandidates.length),corporateRosterRows:d.facilities.facilities.length,corporateMilestones:d.corporate.events.length,unrecognizedApplicationReferences:count(issues,x=>x.type!=="analystOrdinals")}};
  if(analyst.length){const keys=new Set(analyst.map(r=>norm(r.key)).filter(valid));summary.analyst={rows:analyst.length,distinctValidKeys:keys.size,blankLabel:count(analyst,r=>!r.label),applicantLiteralNames:new Set(analyst.map(r=>norm(r.applicant))).size,publicOverlap:count(publicRows,a=>keys.has(a.application)),analystOnly:count([...keys],k=>!publicKeys.has(k)),publicOnly:count(publicRows,a=>!keys.has(a.application)),combinedUnion:allRows.length,missingDirectCovered:count(publicRows,a=>!a.decisions.length&&keys.has(a.application)),directOverlap:count(publicRows,a=>a.decisions.length&&keys.has(a.application)),invalidRows:count(issues,x=>x.type==="analystOrdinals")};}
  return {summary,publicGraph:{applicationEdges:publicRows,listingCandidates,udiCandidates,catalogueCandidates,notes:"Source ordinals are one-based within pinned inputs. Application references are as reported, not ownership or exact SKU equivalence. Normalized-name and literal REF/model matches are review candidates only. Retain existing original-source holds."},privateGraph:analyst.length?{applicationEdges:allRows,analystRows:analyst,issues}:null};
}
export function loadPinned(root) {
  return Object.fromEntries(Object.entries(SOURCES).map(([key,s])=>{
    const bytes=fs.readFileSync(path.join(root,s.path));
    const sha=crypto.createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
    if(sha!==s.blob)throw Error('Source blob mismatch: '+s.path);
    return [key,JSON.parse(bytes.toString('utf8'))];
  }));
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2);
  const root=args.shift();
  if(!root)throw Error('Usage: node scripts/reconcile-stago-group-portfolio.mjs /path/to/pinned/ImportDemo [--analyst /private/mapping.csv] [--private-output /private/report.json]');
  let analyst=[],output=null;
  while(args.length){const opt=args.shift(), value=args.shift();if(!value)throw Error('Missing option value');if(opt==='--analyst')analyst=parseAnalystCsv(fs.readFileSync(value,'utf8'));else if(opt==='--private-output')output=value;else throw Error('Unknown option: '+opt);}
  const result=reconcileGroup(loadPinned(root),analyst);
  if(output){
    if(!result.privateGraph)throw Error('Private output requires analyst input');
    const repo=fs.realpathSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'..'));
    const parent=fs.realpathSync(path.dirname(path.resolve(output)));
    const dest=path.join(parent,path.basename(output));
    const rel=path.relative(repo,dest);
    if(!rel||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel)))throw Error('Private output must be outside repository');
    fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600});
  }
  // No analyst row, applicant, application number or mapping is printed.
  console.log(JSON.stringify({summary:result.summary,publicGraph:result.publicGraph},null,2));
}
