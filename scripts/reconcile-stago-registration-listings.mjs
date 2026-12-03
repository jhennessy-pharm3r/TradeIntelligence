import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function reconcileListings(source,index,receipt,specs,pin,targetPath,targetBlob){
 const assert=(condition,msg)=>{if(!condition)throw Error(msg);};
 const key=(fei,name,code,k,pma)=>JSON.stringify([fei,name,code,k||null,pma||null]);
 const byFei=new Map(receipt.projection.rows.filter(r=>r.address_type_as_filed==='F').map(r=>[r.fei,r])),byKey=new Map(),ordinals=[],countsByFei={};let expanded=0;
 assert(source.source_kind==='registrationlisting'&&source.source_export_date==='2026-11-30','Unexpected source snapshot');
 for(const [i,{type,fei,record:x}] of source.records.entries()){
  const reg=x.registration,verified=byFei.get(fei);
  assert(type==='confirmed_registration_fei'&&reg.fei_number===fei&&verified&&reg.name===verified.establishment_name_as_filed&&reg.registration_number===verified.registration_number&&reg.iso_country_code===verified.country,'Facility identity fields disagree; hold for review '+fei);
  assert(x.proprietary_name.length&&x.products.length&&Array.isArray(x.establishment_type),'Missing listing dimension');countsByFei[fei]=(countsByFei[fei]||0)+1;const refs=[];
  for(const name of x.proprietary_name)for(const p of x.products){
   assert(typeof name==='string'&&name.trim()&&/^[A-Z0-9]{3}$/.test(p.product_code)&&/^\d{4}-\d{2}-\d{2}$/.test(p.created_date),'Invalid projected value');
   assert(!x.k_number||/^(K\d{6}|DEN\d{6})$/.test(x.k_number),'Unrecognized reported application: '+x.k_number);assert(!x.pma_number,'Unexpected PMA scope; review');
   const k=key(fei,name,p.product_code,x.k_number,x.pma_number),v=byKey.get(k)||[];v.push({ordinal:i+1,createdDate:p.created_date,roles:[...x.establishment_type].sort()});byKey.set(k,v);refs.push(k);expanded++;
  }
  ordinals.push({sourceKey:'registrationlisting:'+String(i+1),sourceOrdinal:i+1,fei,combinationKeys:[...new Set(refs)],expandedObservations:refs.length,disposition:'reviewed-upstream-public-projection',reason:'Pinned sanitized FDA export; exact registration identity fields agree with checked weekly address record; individual listing IDs unavailable in this source.'});
 }
 const seen=new Set(),keyToId=new Map();
 const rows=index.registered_products.map((v,i)=>{
  const k=key(v.manufacturer_fei,v.proprietary_name,v.fda_product_code,v.k_number,v.pma_number),matches=byKey.get(k),verified=byFei.get(v.manufacturer_fei);
  assert(matches?.length&&!seen.has(k)&&verified,'Duplicate or missing index combination');seen.add(k);
  assert(v.registered_establishment===verified.establishment_name_as_filed&&v.manufacturer_country===verified.country&&v.manufacturer_registration_number===verified.registration_number,'Index establishment mismatch');
  assert(matches.some(x=>x.createdDate===v.registration_product_created_date&&JSON.stringify(x.roles)===JSON.stringify([...v.activity_roles].sort())),'Index date/role projection mismatch');
  const id='registration-index-'+String(i+1).padStart(4,'0');keyToId.set(k,id);
  return {id,sourceIndexOrdinal:i+1,fei:v.manufacturer_fei,establishment:v.registered_establishment,filedCountry:v.manufacturer_country,registrationNumber:v.manufacturer_registration_number,label:v.proprietary_name,code:v.fda_product_code,application:v.k_number||null,createdDates:[...new Set(matches.map(x=>x.createdDate))].sort(),reportedRoles:[...new Set(matches.flatMap(x=>x.roles))].sort(),sourceOrdinals:[...new Set(matches.map(x=>x.ordinal))].sort((a,b)=>a-b),occurrences:matches.length,facilityRecord:'fda-facility-'+v.manufacturer_fei};
 });
 assert(seen.size===byKey.size&&seen.size===index.counts.distinct_fei_proprietary_name_code_k_combinations&&expanded===index.counts.exploded_registered_products&&source.records.length===index.counts.raw_registration_listing_rows,'Projection count mismatch');
 for(const row of ordinals){row.targetIds=row.combinationKeys.map(k=>keyToId.get(k));delete row.combinationKeys;assert(row.targetIds.every(Boolean),'Unmapped source row');}
 const counts={listingSourceRows:source.records.length,expandedObservations:expanded,distinctCombinations:rows.length,reportedFeis:Object.keys(countsByFei).length,distinctCodes:new Set(rows.map(r=>r.code)).size,countsByFei};
 const scope='Reviewed upstream: selected FDA registration/listing export, not an independent original listing replay. One distinct FEI, exact proprietary name, FDA code and reported application tuple. Source creation dates are not authorization dates. No commercial SKU, REF, DI, current registration, ownership, material, physical shipment or tariff inference.';
 const upstream={repository:'jhennessy-pharm3r/ImportDemo',commit:pin,sourceDate:source.source_export_date,sources:specs.map(s=>({...s,url:'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+pin+'/'+s.path}))};
 return {runtime:{schemaVersion:1,upstream,scope,counts,rows},ledger:{schemaVersion:1,upstream,scope,counts,targetReceipt:{path:targetPath,blob:targetBlob,grain:'Exact registration identity fields only; not listing IDs'},sourceRows:ordinals,indexRows:rows.map(v=>({sourceKey:'product-index:'+v.sourceIndexOrdinal,targetId:v.id,sourceOrdinals:v.sourceOrdinals,disposition:'reviewed-upstream-public-projection',route:'#/products?country=US',facilityEvidenceRoute:'#/organization?country=US&record='+v.facilityRecord}))}};
}
const specs=[
  {
    "path": "data/stago/published/registrationlisting.json",
    "blob": "3dc98783cb86ca0c34751daa542ced10e0ec41b2"
  },
  {
    "path": "data/stago/regulatory/product_index.json",
    "blob": "fa7a9747698930aa17b4efb24705856e68a4de1a"
  }
]
;
const pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',targetPath='lanes/c-fda-identity/registration-identity-receipt.json',targetBlob='a22b15bbfdafb98f21fde57e96fe95edab89720a';
const root=new URL('../',import.meta.url);
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export async function replay(){const upstream=await Promise.all(specs.map(async s=>{const res=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+pin+'/'+s.path);assert(res.ok,'Upstream unavailable '+s.path);const bytes=Buffer.from(await res.arrayBuffer());assert.equal(gitBlob(bytes),s.blob,'Pinned source changed');return JSON.parse(bytes);}));const target=readFileSync(new URL(targetPath,root));assert.equal(gitBlob(target),targetBlob,'Facility receipt changed; review exact anchor');const output=reconcileListings(...upstream,JSON.parse(target),specs,pin,targetPath,targetBlob);assert.deepEqual(output.runtime,JSON.parse(readFileSync(new URL('src/stago-listing-directory.runtime.json',root))));assert.deepEqual(output.ledger,JSON.parse(readFileSync(new URL('docs/parity/stago-registration-listing-reconciliation.json',root))));console.log('STAGO REGISTRATION DIRECTORY VERIFIED',JSON.stringify(output.runtime.counts));}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await replay();
