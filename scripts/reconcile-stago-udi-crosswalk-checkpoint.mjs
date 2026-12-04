// Aggregate-only reconciliation. Local inputs; never log rows or upload receipts.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
export function aggregate({prior,supplement,index,gap,directory,current,history,admitted}){
  const must=(ok,msg)=>{if(!ok)throw Error(msg)};
  const distinct=a=>new Set(a).size, exact=(v)=>typeof v==="string"&&v.trim()!==""?v.trim():null;
  const key=r=>JSON.stringify([r.di,r.key]);
  const p=new Map(prior.rows.map(r=>[key(r),r]));
  must(p.size===prior.rows.length&&prior.rows.length===162,"prior cohort mismatch");
  const ss=new Set(supplement.rows.map(key));
  must(ss.size===162&&supplement.rows.length===162&&[...ss].every(k=>p.has(k)),"supplement cohort mismatch");
  const decisions=new Map();
  for(const x of index.direct_510k){must(!decisions.has(x.k_number),"duplicate direct decision");decisions.set(x.k_number,x.product_code)}
  for(const x of gap.rows){must(!decisions.has(x.application)&&x.decision?.productCode,"missing or overlapping recovered decision");decisions.set(x.application,x.decision.productCode)}
  const published=new Set([...index.direct_510k.map(x=>x.k_number),...admitted.rows.map(x=>x.application)]);
  must(decisions.size===131&&published.size===128&&[...published].every(k=>decisions.has(k)),"unexpected decision inventory");
  const held=new Set(["registration-index-0301","registration-index-0369"]);
  must(held.size===directory.rows.filter(x=>held.has(x.id)).length,"held directory missing");
  const validDirectory=directory.rows.filter(x=>!held.has(x.id));
  const priorDual=r=>r.nlmStatus==="dual-selector-exact-pair-matched";
  const appPairs=new Set(), applicationKeys=new Set(), supporting=new Set(), exactListings=new Set(), diListingPairs=new Set();
  const exactDecisionDispositions={admittedCodeMatch:0,heldCodeMatch:0,codeMissingOrMismatch:0,noDecision:0};
  let fda=0,nlm=0,fieldAgreement=0,fieldDisagreement=0,withSubmissions=0,withoutSubmissions=0,withModel=0,withRef=0,withMatchingListing=0;
  let unitOfUse=0,packageId=0,otherNonprimary=0;
  const catalogue={modelCurrent:{udi:new Set(),refs:new Set(),observations:new Set()},modelHistory:{udi:new Set(),refs:new Set(),observations:new Set()},refCurrent:{udi:new Set(),refs:new Set(),observations:new Set()},refHistory:{udi:new Set(),refs:new Set(),observations:new Set()}};
  const cross=(bucket,value,id,rows)=>{if(!value)return;rows.forEach((r,i)=>{if(exact(r.reference_number)===value){bucket.udi.add(id);bucket.refs.add(value);bucket.observations.add(i)}})};
  for(const r of supplement.rows){
    const id=key(r),old=p.get(id);
    must(r.publicationStatus==="held"&&old.publicationStatus==="held","unexpected row admission");
    if(r.openFdaStatus!=="exact-pair-matched")continue;
    const a=r.openFda;must(a.di===r.di&&a.key===r.key,"FDA identity mismatch");fda++;
    const n=priorDual(r)?r:priorDual(old)?old:null;
    if(n){must(n.nlm?.di===r.di&&n.nlm?.key===r.key,"NLM identity mismatch");nlm++;
      if(r.fdaNlmComparison?.differences?.length)fieldDisagreement++;else if(r.fdaNlmComparison?.differences?.length===0)fieldAgreement++;
      for(const item of n.nlm.packageIdentifiers??[]){if(item.type==="Unit of Use")unitOfUse++;else if(item.type==="Package")packageId++;else otherNonprimary++;}
    }
    const model=exact(a.model),ref=exact(a.ref);
    if(model)withModel++;if(ref)withRef++;
    cross(catalogue.modelCurrent,model,id,current.products);cross(catalogue.modelHistory,model,id,history.records);
    cross(catalogue.refCurrent,ref,id,current.products);cross(catalogue.refHistory,ref,id,history.records);
    const submissions=a.submissions??[];
    if(submissions.length)withSubmissions++;else withoutSubmissions++;
    let found=false;
    for(const s of submissions){
      const number=exact(s.number);must(number,"invalid submission number");const edge=JSON.stringify([id,number,s.supplement??null]);
      if(appPairs.has(edge))continue;
      appPairs.add(edge);applicationKeys.add(number);
      const code=decisions.get(number);
      if(!code)exactDecisionDispositions.noDecision++;
      else if(!(a.codes??[]).includes(code))exactDecisionDispositions.codeMissingOrMismatch++;
      else if(!published.has(number))exactDecisionDispositions.heldCodeMatch++;
      else {exactDecisionDispositions.admittedCodeMatch++;supporting.add(number);}
      for(const x of validDirectory)if(x.application===number&&(a.codes??[]).includes(x.code)){exactListings.add(x.id);diListingPairs.add(JSON.stringify([id,x.id]));found=true;}
    }
    if(found)withMatchingListing++;
  }
  must(fda===162&&nlm===137,"unexpected replay coverage");
  must(fieldAgreement+fieldDisagreement===nlm,"missing comparison");
  must(Object.values(exactDecisionDispositions).reduce((a,b)=>a+b,0)===appPairs.size,"unbalanced dispositions");
  return {identity:{fda,nlmDual:nlm,nlmUnresolved:162-nlm,fieldAgreement,fieldDisagreement,withModel,withExplicitRef:withRef},submission:{udiWithSubmissions:withSubmissions,udiWithoutSubmissions:withoutSubmissions,distinctUdiSubmissionSupplementEdges:appPairs.size,distinctApplicationKeys:applicationKeys.size,decisionDispositions:exactDecisionDispositions,distinctAdmittedCodeMatchedApplicationKeys:supporting.size,reverseDecisionInventory:published.size},listing:{udiWithExactApplicationCodeListing:withMatchingListing,distinctNonHeldListingRows:exactListings.size,distinctUdiListingPairs:diListingPairs.size,reverseNonHeldListingInventory:validDirectory.length},catalogue:Object.fromEntries(Object.entries(catalogue).map(([k,v])=>[k,{distinctUdi:v.udi.size,distinctRefStrings:v.refs.size,sourceObservations:v.observations.size}])),nonprimaryIdentifierObservations:{unitOfUse,package:packageId,other:otherNonprimary},admission:{newRuntimeRows:0,newProductIdentities:0},limitations:["Exact key/code joins are reference relationships only, not commercial variant identity, ownership, current authorization, manufacture, materials or trade.","Model strings and explicit catalogue REF fields are separate candidate joins. Historical catalogue observations are edition-specific, not current products.","NLM unresolved identities and cross-source field differences remain held; absence of a listing, submission or catalogue match is not absence of a product."]};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const audit=JSON.parse(readFileSync(new URL('../docs/audits/stago-udi-crosswalk-checkpoint-2026-12-04.json',import.meta.url),'utf8'));
  const order=['prior','supplement','index','gap','directory','current','history','admitted'];
  if(process.argv.length!==10) throw Error('Provide eight local JSON files in order: '+order.join(', '));
  const input={};
  for(const [i,name] of order.entries()){
   const bytes=readFileSync(process.argv[i+2]);
   const receipt=audit.receipts[name];
   const hash=receipt?createHash('sha256').update(bytes).digest('hex'):createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');
   assert.equal(hash,receipt?receipt.jsonSha256:audit.pins[name].gitBlob,'Input fingerprint mismatch: '+name);
   input[name]=JSON.parse(bytes);
  }
  const result=aggregate(input);
  assert.deepEqual(result,audit.result);
  console.log(JSON.stringify(result,null,2));
  
}
