import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
export function reconcileNames(source,listing,udi,decisionRows){
 const norm=s=>String(s??"").replace(/[®™]/g,"").normalize("NFKD").toUpperCase().replace(/[^A-Z0-9.]/g,"");
 const party=s=>norm(s);
 const parties=new Set(["DIAGNOSTICA STAGO, INC.","DSRV, INC.","TCOAG IRELAND LIMITED","TCOAG DEUTSCHLAND GMBH"].map(party));
 const familyName=s=>String(s??"").replace(/[®™]/g,"").trim().replace(/\s*(?:\d+\s*[x×]\s*)?\d+(?:\.\d+)?\s*mL\s*(?:\(\s*\d+\s*NIH\s*\))?\s*$/i,"").trim();
 const pack=s=>{const m=String(s??"").match(/(?:^|\s)(?:(\d+)\s*[x×]\s*)?(\d+(?:\.\d+)?)\s*mL\s*(?:\(\s*(\d+)\s*NIH\s*\))?\s*$/i);return m?{units:m[1]??null,volumeMl:m[2],potencyNIH:m[3]??null}:null;};
 const factor=s=>String(s??"").toUpperCase().match(/\bFACTOR\s+(XII|XI|VIII|VII|VI|IV|IX|III|II|V|X|I)\b/)?.[1]??null;
 const dec=new Map(decisionRows.map(x=>[x.application,x]));
 const edges=[], reverse={listing:new Map(),udi:new Map(),decision:new Map()}, conflicts=[], groups=[];
 for(const row of source.rows){
  const refKey=row.namespace+"|"+row.ref, exact=norm(row.designation), family=row.family?norm(row.family):null;
  const group={refKey,designation:row.designation,edges:[],applicationKeys:[],disposition:"held_no_name_candidate"};
  function check(cohort,x,i,label,asFiledParty,keys){
   if(!parties.has(party(asFiledParty))||!label||row.namespace!=="Tcoag-publisher-order-code")return;
   const target=norm(label), derived=norm(familyName(label)), p=pack(label), q=pack(row.designation);
   let kind=target===exact?"normalized_name_equal":family&&(target===family||derived===family)?"family_name_candidate":null;
   if(!kind)return;
   if(row.kind!=="product_table_designation")kind="scoped_model_or_summary_name_candidate";
   const packStatus=p&&q?(p.volumeMl!==q.volumeMl?"different_volume":p.potencyNIH&&q.potencyNIH&&p.potencyNIH!==q.potencyNIH?"different_potency":"volume_agrees_pack_or_potency_unresolved"):"not_comparable";
   const sourceId=cohort+":"+(i+1),app=[...new Set(keys.filter(k=>typeof k==="string"&&k.trim()))].sort();
   const edge={refKey,sourceId,kind,asFiledParty,asFiledName:label,packStatus,applicationReferences:app.map(key=>{const d=dec.get(key);const f=factor(label),g=factor(d?.deviceName);const conflict=Boolean(f&&g&&f!==g);if(conflict)conflicts.push({refKey,sourceId,application:key,listingOrUdiFactor:f,decisionFactor:g,reason:"explicit_factor_number_disagreement"});if(d){reverse.decision.set(key,(reverse.decision.get(key)??0)+1);}return{key,decisionFound:!!d,decisionName:d?.deviceName??null,originalApplicant:d?.applicant??null,disposition:conflict?"held_factor_number_disagreement":"held_reported_reference_only"};})};
   edges.push(edge);group.edges.push(edge);reverse[cohort].set(i+1,(reverse[cohort].get(i+1)??0)+1);
  }
  listing.forEach((x,i)=>check("listing",x,i,x.proprietary_name,x.registered_establishment,[x.k_number,x.pma_number]));
  udi.forEach((x,i)=>check("udi",x,i,x.brand_name,x.company_name,(x.premarket_submissions??[]).map(p=>p.submission_number)));
  group.applicationKeys=[...new Set(group.edges.flatMap(e=>e.applicationReferences.map(x=>x.key)))].sort();
  if(group.edges.length)group.disposition="held_name_candidates";
  groups.push(group);
 }
 const reverseRows={listing:listing.map((_,i)=>({ordinal:i+1,candidateEdges:reverse.listing.get(i+1)??0})),udi:udi.map((_,i)=>({ordinal:i+1,candidateEdges:reverse.udi.get(i+1)??0})),decisions:decisionRows.map(d=>({application:d.application,candidateReferences:reverse.decision.get(d.application)??0}))};
 const summary={catalogueRefs:groups.length,refsWithNameCandidates:groups.filter(g=>g.edges.length).length,refsWithReportedApplicationReferences:groups.filter(g=>g.applicationKeys.length).length,listingRows:listing.length,udiRows:udi.length,listingMatchedRows:reverse.listing.size,udiMatchedRows:reverse.udi.size,nameEdges:edges.length,distinctReportedApplicationKeys:new Set(groups.flatMap(g=>g.applicationKeys)).size,recoveredDecisionKeys:reverse.decision.size,factorDisagreements:conflicts.length,explicitDifferentVolumeEdges:edges.filter(e=>e.packStatus==="different_volume").length};
 if(edges.length!==reverseRows.listing.reduce((a,b)=>a+b.candidateEdges,0)+reverseRows.udi.reduce((a,b)=>a+b.candidateEdges,0))throw Error("name parity");
 return {scope:"All exact and family name candidates held; no catalogue/DI/application SKU identity, current holder, shipment or manufacture inferred. Explicit factor discrepancy holds even when FDA product codes agree.",summary,groups,reverseRows,conflicts};
}
function readPinned(p,sha){const b=fs.readFileSync(p);if(crypto.createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex')!==sha)throw Error('Blob mismatch '+p);return JSON.parse(b);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const upstream=process.argv[2];if(!upstream)throw Error('Usage: node scripts/reconcile-tcoag-catalogue-names.mjs /path/to/pinned/ImportDemo');const i=readPinned(path.join(upstream,'data/stago/regulatory/product_index.json'),'fa7a9747698930aa17b4efb24705856e68a4de1a');const u=readPinned(path.join(upstream,'data/stago/udi/catalogue.json'),'898478a0bdc1f3be8e65032d0774d90b9d8de1d4');const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const d=readPinned(path.join(root,'src/stago-application-gap.runtime.json'),'ab66de2b45633b935c371ce646d090a10f33289e');const s=JSON.parse(fs.readFileSync(path.join(root,'docs/audits/tcoag-catalogue-name-seed-2026-12-04.json')));process.stdout.write(JSON.stringify(reconcileNames(s,i.registered_products,u.records,d.rows),null,2)+'\n');}
