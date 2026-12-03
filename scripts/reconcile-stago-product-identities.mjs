import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function reconcileProductIdentity(upstream,targets,specs,paths,blobs,pin,targetCommit){
  const [udi,decisions]=upstream,[release,destiny,equipment,analyzer,ggn,other,de,instrument]=targets;
  const assert=(v,msg)=>{if(!v)throw Error(msg);};
  const pair=(di,key)=>JSON.stringify([di,key]);
  const route=(q,record='')=>'#/products?q='+encodeURIComponent(q)+'&country=US'+(record?'&record='+encodeURIComponent(record):'');
  const target=(index,id,route,cohort)=>({path:paths[index],blob:blobs[index],id,route,cohort});
  const targetDi=new Map();
  const insertDi=(di,key,t)=>{const k=pair(di,key);assert(!targetDi.has(k),'Duplicate exact DI target');targetDi.set(k,t);};
  for(const c of release.claims.filter(c=>c.udiScope))insertDi(c.originalId,c.udiScope.publicRecordKey,target(0,c.id,route(c.originalId,c.id),'canonical'));
  for(const [i,rows] of [[1,[destiny]],[2,equipment],[3,analyzer],[7,[instrument]]])for(const {identity:v} of rows)insertDi(v.primaryDi,v.publicDeviceRecordKey,target(i,v.primaryDi,route(v.primaryDi),'supporting'));
  assert(udi.records.length===udi.matched_distinct_record_keys,'Upstream UDI grain mismatch');
  const seenDi=new Set();const records=udi.records.map((x,i)=>{
    const di=x.device_identifier,key=x.public_device_record_key,k=pair(di,key);
    assert(typeof di==='string'&&di.length>0&&typeof key==='string'&&key.length>0&&!seenDi.has(k),'Missing or duplicate exact UDI identity');seenDi.add(k);
    const t=targetDi.get(k);
    return {sourceKind:'udi',sourceKey:'udi:'+k,sourceOrdinal:i+1,sourceBlob:specs[0].blob,deviceIdentifier:di,publicRecordKey:key,disposition:t?'accepted-existing-verified-reader':'held-original-source-review',matchMethod:t?'Exact primary DI and public record key':'No exact pair in current verified reader',targetRecord:t??null};
  });
  const targetDecisions=new Map();
  const add=(id,date,code,party,name,t,pathway)=>{assert(!targetDecisions.has(id),'Duplicate decision identity');targetDecisions.set(id,{id,date,code,party,name,target:t,pathway});};
  for(const c of release.claims.filter(c=>c.decisionScope))add(c.originalId,c.date,c.decisionScope.productCode,c.decisionScope.applicant,c.title,target(0,c.id,route(c.originalId,c.id),'canonical'),'510(k)');
  for(const c of ggn.decisions)add(c.kNumber,c.decisionDate,c.productCode,c.applicantAsFiled,c.deviceNameAsFiled,target(4,c.kNumber,route(c.kNumber),'supporting'),'510(k)');
  for(const c of other.decisions)add(c.kNumber,c.decisionDate,c.productCode,c.applicant,c.deviceName,target(5,c.kNumber,route(c.kNumber),'supporting'),'510(k)');
  const dd=de.decision;add(dd.decisionKey,dd.decisionDate,dd.productCodeAsPrinted,dd.requesterAsPrinted,dd.deviceNameAsPrinted,target(6,dd.decisionKey,route(dd.decisionKey),'supporting'),'De Novo');
  const seenDecisions=new Set();
  for(const [i,{record:x}] of decisions.records.entries()){
    const k=x.k_number;assert(/^(K\d{6}|DEN\d{6})$/.test(k)&&!seenDecisions.has(k),'Unexpected or duplicate FDA decision key');seenDecisions.add(k);
    const match=targetDecisions.get(k);
    const exact=match&&x.decision_date===match.date&&x.product_code===match.code&&x.device_name===match.name;
    const partyMatch=match?x.applicant===match.party?'exact':x.applicant.toLowerCase()===match.party.toLowerCase()?'case-only-difference':'different-as-reported-string':null;
    records.push({sourceKind:'decision',sourceKey:'decision:'+k,sourceOrdinal:i+1,sourceBlob:specs[1].blob,decisionKey:k,reportedDecisionDate:x.decision_date,reportedProductCode:x.product_code,pathway:exact?match.pathway:null,reportedPartyComparison:partyMatch,disposition:exact?'accepted-existing-verified-reader':'held-original-source-review',matchMethod:exact?'Exact decision key, date, product code and device label; party string separately compared':'Exact record-level decision match not verified',targetRecord:exact?match.target:null});
  }
  const ds=records.filter(x=>x.sourceKind==='decision'),us=records.filter(x=>x.sourceKind==='udi'),count=(rows,fn)=>rows.filter(fn).length;
  const counts={udiSourcePairs:us.length,udiCanonical:count(us,x=>x.targetRecord?.cohort==='canonical'),udiSupporting:count(us,x=>x.targetRecord?.cohort==='supporting'),udiHeld:count(us,x=>!x.targetRecord),decisionSourceRows:ds.length,decisionCanonical510k:count(ds,x=>x.pathway==='510(k)'&&x.targetRecord?.cohort==='canonical'),decisionSupporting510k:count(ds,x=>x.pathway==='510(k)'&&x.targetRecord?.cohort==='supporting'),decisionSupportingDeNovo:count(ds,x=>x.pathway==='De Novo'&&x.targetRecord?.cohort==='supporting'),decisionHeld:count(ds,x=>!x.targetRecord),decisionPartyCaseDifferences:count(ds,x=>x.reportedPartyComparison==='case-only-difference'),decisionPartyOtherDifferences:count(ds,x=>x.reportedPartyComparison==='different-as-reported-string')};
  return {schemaVersion:1,upstream:{repository:'jhennessy-pharm3r/ImportDemo',commit:pin,sources:specs.map(s=>({...s,url:'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+pin+'/'+s.path,grain:s.kind==='udi'?'Exact primary DI and public device record key':'One selected FDA decision key (source filename does not determine pathway)'}))},targetCommit,targetSupplement:{path:paths[7],blob:blobs[7],sourceReceipt:'lanes/d-i-accessgudid-ordinal35/receipt.json'},scope:'Pinned upstream record identities versus existing independently verified evidence readers. Not complete product, current authorization, ownership, or composition coverage. DI/record keys and FDA decisions are different grains and never added. Held records not published as facts.',counts,records};
}
const specs=[
  {
    "kind": "udi",
    "path": "data/stago/udi/catalogue.json",
    "blob": "898478a0bdc1f3be8e65032d0774d90b9d8de1d4"
  },
  {
    "kind": "decision",
    "path": "data/stago/published/510k.json",
    "blob": "42762650d0962ebc947520e0b760ac54e5cbf076"
  }
]
;
const paths=[
  "public/data/release.json",
  "lanes/d-i-accessgudid-destiny/receipt.json",
  "src/accessgudid-tcoag-equipment.runtime.json",
  "src/accessgudid-analyzer-software.runtime.json",
  "lanes/d-i-fda-ggn-reader/runtime.json",
  "lanes/d-i-fda-other-510k-reader/runtime.json",
  "lanes/d-i-fda-den180017-reader/runtime.json",
  "src/accessgudid-stago-instrument.runtime.json"
]
;
const blobs=[
  "45d407b4fdaa1a9570653c8a5ff41c1a4aa0eee9",
  "e856cf421012038755356908e29cd3d7c96b5cd4",
  "cc9d95f3e493405a784f7546d1dc8e45bba1d2bf",
  "f5499c629cdd65f1c96e39a181ace9c82007c83a",
  "17a50fb45030caa81fbbdb60e80f0e945c733c79",
  "6c9b3daa6341bc97fbc6dad7b555b35942a32afc",
  "d2ca5b7fdf6d274e185c1a4946152fd117e6870e",
  "6603847e10150e1a8c26eca0170e9432b5167d24"
]
;
const pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b';
const targetCommit='7fb1c6f913227ac4bf041c4daa8942e2486cf89e';
const root=new URL('../',import.meta.url);
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export const summaryFor=ledger=>({upstreamCommit:ledger.upstream.commit,counts:ledger.counts,scope:ledger.scope});
async function loadOfficialBlob(file){
 const response=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+pin+'/'+file);
 assert(response.ok,'Upstream access failure '+file);
 return Buffer.from(await response.arrayBuffer());
}
// A local byte supply is also admissible; the exact pinned Git blob must match either way.
export async function buildLedger(loadSource=loadOfficialBlob){
 const docs=await Promise.all(specs.map(async s=>{const b=await loadSource(s.path);
  assert.equal(gitBlob(b),s.blob,'Pinned source mismatch');return JSON.parse(b);}));
 const targets=paths.map((p,i)=>{const b=readFileSync(new URL(p,root));assert.equal(gitBlob(b),blobs[i],'Target reader changed: refresh ledger '+p);return JSON.parse(b);});
 return reconcileProductIdentity(docs,targets,specs,paths,blobs,pin,targetCommit);
}
export async function replay(loadSource){
 const ledger=await buildLedger(loadSource);
 assert.deepEqual(ledger,JSON.parse(readFileSync(new URL('docs/parity/stago-product-identity-reconciliation.json',root))));
 assert.deepEqual(summaryFor(ledger),JSON.parse(readFileSync(new URL('src/stago-product-identity-coverage.runtime.json',root))));
 console.log('STAGO PRODUCT IDENTITY RECONCILIATION VERIFIED',JSON.stringify(ledger.counts));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await replay();
