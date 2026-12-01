import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
const h=x=>createHash('sha256').update(x).digest('hex');
const manifest=JSON.parse(readFileSync('scripts/integration-inputs.json'));
function pinned(x) {
 const raw=execFileSync('git',['show',x.commit+':'+x.path]);
 if(h(raw)!==x.sha256)throw Error('Source artifact hash mismatch: '+x.path);
 const d=JSON.parse(raw);return d.tables??d;
}
const b=pinned(manifest.identity);
const d=pinned(manifest.products);
const ref='public/data/release.json';
const baseline=JSON.parse(execFileSync('git',['show','08454d8e93761ca49b013fdb7f6e89cb7a424068:'+ref]));
const entries=[
 [b,'evidence-stago-us-american-bioproducts','stago-former-us-name','Stago’s former U.S. name','organization','US','Corporate name history','Stago U.S. milestones','', 'first-party-record'],
 [b,'evidence-lemgo-lehbrinksweg','stago-lemgo-site','Lemgo instruments and consumables site','organization','DE','Company-reported site','Lemgo facility directory','', 'first-party-record'],
 [d,'claim:de:na:00801','product-sta-maxi-reducer','STA-Maxi Reducer','products','US','North American catalogue observation','00801','00801','original-bytes'],
 [b,'evidence-lemgo-makes-00801','partner-tcoag-makes-00801','Tcoag Deutschland GmbH: manufacturing establishment','partners','VN','Manufacturing establishment named in device declaration','632785','00801','official-index'],
 [b,'evidence-stago-device-owner-00801','partner-stago-owns-device-00801','Diagnostica Stago S.A.S.: device owner','partners','VN','Device owner named in device declaration','632785','00801','official-index'],
 [d,'claim:de:en:58832','product-ta-8v','TA-8V platelet aggregometer','products',null,'English-language catalogue observation','58832','58832','original-bytes'],
 [b,'evidence-frouard-makes-58832','partner-sd-makes-58832','SD Innovation SAS: manufacturing establishment','partners','VN','Manufacturing establishment named in device declaration','651213','58832','official-index'],
 [b,'evidence-stago-distributes-sd-aggregometer','partner-stago-distributes-aggregometer','Diagnostica Stago S.A.S.: aggregometer distributor','partners',null,'Manufacturer-described distributor, product family only','Distributor listing','', 'first-party-record'],
];
const sourceMap=new Map(baseline.sources.map(s=>[s.id,{...s,accessMethod:'original-bytes'}]));
const claims=baseline.claims.map(c=>({...c,relatedKey:''}));
for(const [dataset,cid,id,title,topic,jurisdiction,grain,originalId,relatedKey,accessMethod] of entries){
 const c=dataset.evidence_claims.find(x=>x.id===cid);
 const s=dataset.source_documents.find(x=>x.id===c?.document_id);
 if(c?.status!=='directly_documented'||!s||(s.access!=='public'&&s.public!==true)||
   !['link_and_facts_only','link_and_factual_summary_only'].includes(s.rights??s.rights_status))throw Error('Ineligible source claim '+cid);
 const sourceId=s.id.replaceAll(':','-');
 sourceMap.set(sourceId,{id:sourceId,title:s.title,publisher:s.publisher,url:s.url,retrievedAt:s.reviewed_on??s.retrieval_date,sha256:s.sha256??null,rights:'link-only',accessMethod});
 claims.push({id,title,topic,jurisdiction,date:c.observed_on??c.observation_date??null,status:'documented',grain,finding:c.summary??c.fact,limit:c.limitation??c.limitations,sourceId,locator:c.section??c.locator,originalId,relatedKey});
}
const sources=[...sourceMap.values()];
const coverage=baseline.coverage.map(x=>({
 ...x,
 status:['organization','products','partners'].includes(x.topic)?'pilot':'not_assessed',
 scope:({
  organization:'Pilot evidence: a U.S. name change and one identified German site, not a complete group or facility registry.',
  products:'Pilot evidence: two catalogue references and one historical U.S. premarket decision. Catalogue regions are not verified market authorizations.',
  partners:'Pilot evidence: selected manufacturing, device-owner and distributor declarations. These do not identify a customs importer or any shipment.'
 })[x.topic]??x.scope
}));
const release={...baseline,schemaVersion:'0.2',sources,claims,coverage,receipt:{sourceRecords:sources.length,downloaded:sources.filter(s=>s.accessMethod==='original-bytes').length,parsed:claims.length,rejected:0,published:claims.length,command:'node scripts/build-integrated-pilot.mjs'},inputs:Object.values(manifest)};
release.releaseId='integrated-'+release.asOf+'-'+h(JSON.stringify(release)).slice(0,12);
writeFileSync(ref,JSON.stringify(release,null,2)+'\n');
console.log(release.releaseId,release.receipt);
