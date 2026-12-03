import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
export function reconcileCorporate(history,facilities,leads,roster,release,witness,specs,targets,pin,old){
 const check=(x,m)=>{if(!x)throw Error(m);};const id=n=>'STAGO-'+String(n).padStart(3,'0');
 const events=history.events.map((x,i)=>{const [year,entity,fact,refs,relation]=witness.events[i]||[];check(year===x.year&&entity===x.entity&&x.source===witness.sources.timeline.url,'Changed corporate event '+i);check(refs.every(ref=>release.claims.some(c=>c.id===ref&&c.topic==='organization')),'Missing corporate reader');return {id:'corporate-event-'+(i+1),sourceOrdinal:i+1,year,entity,fact,source:'timeline',locator:'Milestones — '+year,relatedClaimIds:refs,relation};});
 check(events.length===witness.events.length,'Corporate event length changed');
 const map=new Map(witness.addresses.map(a=>[id(a[0]),a]));check(map.size===witness.addresses.length,'Duplicate address witness');
 const addresses=[],facilityRows=[];const rosterById=new Map(roster.candidateDispositions.map(x=>[x.candidateId,x]));
 for(const [i,x] of facilities.facilities.entries()){const oldRow=rosterById.get(x.id);check(x.id===id(i+1)&&oldRow?.ordinal===i+1&&oldRow.inventoryCountry===x.country&&oldRow.inventoryEvidenceClass===x.evidence_class,'Roster identity changed '+x.id);const w=map.get(x.id);
 const target={rosterId:x.id,rosterDisposition:oldRow.disposition,rosterRoute:'#/organization?q='+x.id,rosterEvidenceRefs:[...(oldRow.observationRefs??[]),...(oldRow.administrativeContextRefs??[])]};
 if(w){const [,source,locator,name,address,category]=w;check(witness.sources[source]&&source!=='privacy','Unverified source');addresses.push({id:x.id,sourceOrdinal:i+1,country:x.country,name,address,category,source,locator,matchScope:'Manually reviewed issuer name and address core; no FEI or legal entity crosswalk'});}
 facilityRows.push({sourceKey:'facility-registry:'+x.id,sourceOrdinal:i+1,...target,disposition:w?'issuer-address-observation-and-existing-roster':([2,3,7].includes(i+1)?'existing-roster-only':'held-issuer-address-check'),reason:w?'Separate issuer business-address fact; frozen roster disposition unchanged.':([2,3,7].includes(i+1)?'Separate verified administrative/historical context in existing roster; no new issuer-address claim.':'No eligible fresh issuer-address witness; preserve roster disposition.'),issuerAddressId:w?x.id:null});}
 check(facilityRows.length===roster.candidateDispositions.length&&addresses.length===map.size,'Unaccounted roster or witness rows');
 const alt=history.alternate_locations.map((x,i)=>({sourceKey:'alternate-location:'+(i+1),sourceOrdinal:i+1,disposition:i===4?'issuer-additional-address-observation':'held-original-visual-verification',sourceUrl:x.source,reason:i===4?'Regional issuer page lists Villeny and the La Ferté-Saint-Aubin address. No relocation or operating status inferred.':'Cached privacy contact-list text found, but original PDF visual check unavailable; no alternate address claim published.',targetIds:i===4?['STAGO-012','STAGO-019']:[]}));
 check(alt.length===5&&history.alternate_locations[4].entity==='Agro-Bio','Alternate inventory changed');
 const feis=leads.records.map((x,i)=>({sourceKey:'candidate-fei:'+x.fei,sourceOrdinal:i+1,disposition:'held-name-only-relationship',sourceObservationCount:x.line_rows,reason:'Name-based upstream FDA lead; no exact independently verified group-site or legal identity.',target:null}));
 check(new Set(feis.map(x=>x.sourceKey)).size===feis.length&&feis.every(x=>!facilities.facilities.some(y=>'candidate-fei:'+y.fei===x.sourceKey)),'Unexpected FEI overlap');
 const counts={corporateEvents:events.length,corporateEventsWithExistingContext:events.filter(x=>x.relatedClaimIds.length).length,rosterRows:facilityRows.length,issuerAddressObservations:addresses.length,issuerAddressCountries:new Set(addresses.map(x=>x.country)).size,rosterOnly:facilityRows.filter(x=>x.disposition==='existing-roster-only').length,heldIssuerAddress:facilityRows.filter(x=>x.disposition==='held-issuer-address-check').length,alternateLocations:alt.length,alternateLocationsMatched:alt.filter(x=>x.targetIds.length).length,alternateLocationsHeld:alt.filter(x=>!x.targetIds.length).length,additionalFeiLeads:feis.length,additionalFeiLeadObservations:feis.reduce((n,x)=>n+x.sourceObservationCount,0)};
 const provenance={upstreamCommit:pin,frozenRosterCommit:old,sourceSpecs:specs,targetSpecs:targets,checkedOn:witness.checkedOn,method:witness.method};
 const runtime={schemaVersion:1,provenance,counts,sources:Object.fromEntries(Object.entries(witness.sources).filter(([k])=>k!=='privacy')),events,addresses,scope:'Issuer-reported corporate milestones and named business addresses, not a legal ownership hierarchy, registry validation, operating-site count, coordinate set, FDA registration or trade relationship. Current operation and effective dates are not established. Source-specific address observations and existing frozen roster evidence are separate.'};
 const ledger={schemaVersion:1,provenance,counts,events:events.map(e=>({sourceKey:e.id,sourceOrdinal:e.sourceOrdinal,disposition:'reviewed-issuer-milestone',targetId:e.id,relatedClaimIds:e.relatedClaimIds,matchScope:e.relation,route:'#/organization'})),facilities:facilityRows,alternateLocations:alt,additionalFeiLeads:feis};
 return {runtime,ledger};
}
const root=new URL('../',import.meta.url),specs=[
  {
    "path": "data/stago/corporate_history.json",
    "blob": "1969efb8577989319e4d92ca01eee88d776168b5"
  },
  {
    "path": "data/stago/facility_registry.json",
    "blob": "052586dcf01cafcd98b633f19fd85118e0169f7b"
  },
  {
    "path": "data/stago/facility_candidate_feis.json",
    "blob": "c32111118bbc485f1c7c729145874550c53c0a34"
  }
]
,targets=[
  {
    "path": "lanes/b-c-h-organization-eligibility/ledger.json",
    "blob": "7066251c0ef23675e6ff102f5d74e03273e2e51e"
  },
  {
    "path": "public/data/release.json",
    "blob": "45d407b4fdaa1a9570653c8a5ff41c1a4aa0eee9"
  }
]
,pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',old='d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const read=path=>JSON.parse(readFileSync(new URL(path,root)));
async function upstream(ref,s){const res=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+ref+'/'+s.path);assert(res.ok,'Source unavailable '+s.path);const b=Buffer.from(await res.arrayBuffer());assert.equal(blob(b),s.blob,'Source pin mismatch');return JSON.parse(b);}
export async function replay(){const inputs=await Promise.all(specs.map(s=>upstream(pin,s)));assert.deepEqual(await upstream(old,specs[1]),inputs[1]);const local=targets.map(s=>{const b=readFileSync(new URL(s.path,root));assert.equal(blob(b),s.blob,'Target changed: review crosswalk '+s.path);return JSON.parse(b);});const output=reconcileCorporate(...inputs,...local,read('docs/parity/stago-corporate-footprint-witnesses.json'),specs,targets,pin,old);assert.deepEqual(output.runtime,read('src/stago-corporate-footprint.runtime.json'));assert.deepEqual(output.ledger,read('docs/parity/stago-corporate-footprint-reconciliation.json'));console.log('STAGO CORPORATE FOOTPRINT VERIFIED',JSON.stringify(output.runtime.counts));}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await replay();
