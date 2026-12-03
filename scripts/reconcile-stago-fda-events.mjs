import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function reconcile(input,verifiedRecall,verifiedEnforcement,sourceSpecs,upstreamPin,targetCommit,targetPaths,targetBlobs){
  const assert=(condition,msg)=>{if(!condition)throw new Error(msg);};
  const day=value=>{
    if(!value)return null;
    const s=String(value).replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3');
    assert(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'Invalid source date '+value);
    return s;
  };
  const records=input.flatMap((doc,i)=>{
    const spec=sourceSpecs[i];
    assert(doc.source_kind===spec.kind&&Array.isArray(doc.records),'Unexpected source grain');
    const keys=new Set();
    return doc.records.map(({type,record:x},j)=>{
      const recall=spec.kind==='recall';
      const number=recall?x.product_res_number:x.recall_number;
      const event=recall?x.res_event_number:x.event_id;
      const firm=x.recalling_firm;
      const fei=recall?x.firm_fei_number??null:null;
      const initiated=day(recall?x.event_date_initiated:x.recall_initiation_date);
      const published=day(recall?x.event_date_posted:x.report_date);
      assert(type==='direct_recalling_firm_name_review'&&typeof firm==='string'&&firm.length>0&&/^Z-\d{4}-\d{2,4}$/.test(number)&&/^\d+$/.test(event)&&initiated,'Unexpected identity');
      assert(fei===null||/^\d{10}$|^\d{7}$/.test(fei),'Invalid as-reported FEI');
      assert(!keys.has(number),'Duplicate recall number in source; review grain');keys.add(number);
      const exact=[number,event,firm,initiated];
      const target=recall?verifiedRecall.records.find(v=>v.recallNumber===number&&v.eventId===event&&v.recallingFirm===firm&&v.initiated===initiated&&v.posted===published&&v.fei===fei):verifiedEnforcement.find(v=>v.recallNumber===number&&v.eventId===event&&v.recallingFirm===firm&&v.initiated===initiated&&v.issued===published);
      // Enforcement source has no FEI. A matching recall does not fill it.
      return {sourceKey:spec.kind+':'+number,sourceOrdinal:j+1,sourceKind:spec.kind,sourceBlob:spec.blob,sourcePath:spec.path,recallNumber:number,eventId:event,recallingFirm:firm,reportedFei:fei,initiated,published,publishedMeaning:recall?'CDRH posting':'Enforcement Report issued',identityKey:JSON.stringify(exact),disposition:target?'accepted-existing-verified-reader':'held-original-source-review',reason:target?'Exact source record identity and source-specific dates match independently verified reader.':'Upstream name-selected record; exact original source and in-app evidence path not yet verified in this reconciliation.',targetRecord:target?{path:targetPaths[i],blob:targetBlobs[i],id:recall?target.cfresId:target.recallNumber,route:'#/organization?country=US&record=fda-facility-2245451'}:null};
    });
  });
  const recall=records.filter(x=>x.sourceKind==='recall'),enforcement=records.filter(x=>x.sourceKind==='enforcement');
  const byIdentity=new Map(recall.map(x=>[x.identityKey,x]));
  let pairs=0,conflicts=0;
  const recallByNumber=new Map(recall.map(x=>[x.recallNumber,x]));
  for(const row of enforcement){
    const counterpart=byIdentity.get(row.identityKey);
    if(counterpart){row.counterpartSourceKey=counterpart.sourceKey;counterpart.counterpartSourceKey=row.sourceKey;pairs++;}
    else if(recallByNumber.has(row.recallNumber)){row.counterpartConflict=true;recallByNumber.get(row.recallNumber).counterpartConflict=true;conflicts++;}
  }
  const accepted=(xs)=>xs.filter(x=>x.disposition==='accepted-existing-verified-reader');
  const acceptedRecall=accepted(recall),acceptedEnforcement=accepted(enforcement);
  assert(acceptedRecall.length===verifiedRecall.records.length&&acceptedEnforcement.length===verifiedEnforcement.length,'Independently verified reader no longer fully reconciles');
  const counts={recallRows:recall.length,enforcementRows:enforcement.length,exactCrossSourcePairs:pairs,identityConflicts:conflicts,recallWithoutExactCompanion:recall.length-pairs,enforcementWithoutExactCompanion:enforcement.length-pairs,upstreamRecallEventIds:new Set(recall.map(x=>x.eventId)).size,upstreamEnforcementEventIds:new Set(enforcement.map(x=>x.eventId)).size,verifiedRecallRows:acceptedRecall.length,verifiedEnforcementRows:acceptedEnforcement.length,verifiedRecallEventIds:new Set(acceptedRecall.map(x=>x.eventId)).size,heldRecallRows:recall.length-acceptedRecall.length,heldEnforcementRows:enforcement.length-acceptedEnforcement.length};
  return {schemaVersion:1,upstream:{repository:'jhennessy-pharm3r/ImportDemo',commit:upstreamPin,sources:sourceSpecs.map((s,i)=>({...s,exportDate:input[i].source_export_date,grain:s.kind==='recall'?'FDA device product recall record':'FDA Enforcement Report record',url:'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+upstreamPin+'/'+s.path,selection:'Direct recalling-firm name review; not exhaustive group history.'}))},targetCommit,scope:'Pinned reviewed-upstream inventory vs existing independently checked reader; not independent replay of held rows, current status, or total company recalls. Exact overlap on recall number, event ID, as-reported firm and initiation date. Posting and report issue dates retain separate semantics. Never assign an enforcement FEI from a recall.',counts,records};
}
const sourceSpecs=[
  {
    "kind": "recall",
    "path": "data/stago/published/recall.json",
    "blob": "100d9bd6ad247c256ae875e83254c88f17df1b82"
  },
  {
    "kind": "enforcement",
    "path": "data/stago/published/enforcement.json",
    "blob": "5ca30e1776bade15c6b59f676cb0d868d6f20612"
  }
]
;
const upstreamPin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b';
const targetCommit='0de939fc81230038a124cdb20e016fc8e694c253';
const targetPaths=[
  "lanes/c-g-fda-recall/recall-runtime.json",
  "lanes/c-g-fda-enforcement/enforcement-runtime.json"
]
;
const targetBlobs=[
  "2c0557901152c23eec434ce002f1781a02d73dba",
  "88b97f0281ab64af431fc6ad3641733deb5f45ed"
]
;
const root=new URL('../',import.meta.url);
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function coverageSummary(ledger){return {scope:"Pinned ImportDemo FDA source inventory (2026-11-30 export); reviewed upstream, not exhaustive company recall history.",upstreamCommit:ledger.upstream.commit,counts:ledger.counts,verifiedReader:"#/organization?country=US&record=fda-facility-2245451",sourceLinks:ledger.upstream.sources.map(s=>({kind:s.kind,url:s.url})),verifiedScope:"FEI 2245451, 2025 initiations; four reported FDA event IDs. Enforcement companions are not additional recall events."};}
export async function replay(){
 const input=await Promise.all(sourceSpecs.map(async s=>{const response=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+upstreamPin+'/'+s.path);assert(response.ok,'Upstream access failure '+s.path);const bytes=Buffer.from(await response.arrayBuffer());assert.equal(gitBlob(bytes),s.blob,'Pinned blob mismatch '+s.path);return JSON.parse(bytes); }));
 const targets=targetPaths.map((p,i)=>{const b=readFileSync(new URL(p,root));assert.equal(gitBlob(b),targetBlobs[i],'Target reader changed; refresh reconciliation '+p);return JSON.parse(b);});
 const ledger=reconcile(input,...targets,sourceSpecs,upstreamPin,targetCommit,targetPaths,targetBlobs);
 assert.deepEqual(ledger,JSON.parse(readFileSync(new URL('docs/parity/stago-fda-event-reconciliation.json',root))));
 assert.deepEqual(coverageSummary(ledger),JSON.parse(readFileSync(new URL('src/stago-fda-event-coverage.runtime.json',root))));
 console.log('FDA EVENT RECONCILIATION VERIFIED',JSON.stringify(ledger.counts));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await replay();
