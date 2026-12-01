import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateRelease} from '../src/model.ts';
const url='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K852848';
const raw = process.argv[2] ? readFileSync(process.argv[2]) : execFileSync('curl',['--fail','--silent','--show-error','--location','--max-time','35',url],{maxBuffer:2*1024*1024});
const page=raw.toString();
for(const entry of ['K852848','FDP ASSAY-20 TEST KIT','American Bioproducts Co.','601 N. Jefferson Rd.','10/10/1985','Substantially Equivalent']) {
  if(!page.includes(entry)) throw Error('FDA source no longer substantiates expected pilot field: '+entry);
}
const retrievedAt=process.env.RETRIEVED_AT||new Date().toISOString();
const asOf=retrievedAt.slice(0,10);
const sha256=createHash('sha256').update(raw).digest('hex');
const result=validateRelease({schemaVersion:'0.1',releaseId:'pilot-'+asOf+'-'+sha256.slice(0,12),organizationId:'stago-group',asOf,
sources:[{id:'fda-k852848',title:'FDA 510(k) premarket notification K852848',publisher:'US Food and Drug Administration',url,retrievedAt,sha256,rights:'link-only'}],
claims:[{id:'fda-k852848-decision',title:'FDP Assay-20 Test Kit',topic:'products',jurisdiction:'US',date:'1985-10-10',status:'documented',grain:'FDA premarket decision',finding:'FDA found the device substantially equivalent. Its record lists American Bioproducts Co. as the applicant.',limit:'A premarket decision does not establish the manufacturing site, present market availability, product composition or any shipment. The name is the reported applicant, not a synthesized ownership link.',sourceId:'fda-k852848',locator:'Premarket notification: applicant, device name and decision fields',originalId:'K852848'}],
coverage:[{topic:'organization',status:'not_assessed',scope:'Corporate ownership and site roles are not loaded in this pilot.'},{topic:'products',status:'pilot',scope:'One historical FDA premarket decision is available. This is not a catalogue or a complete U.S. series.'},{topic:'trade',status:'not_assessed',scope:'No source archive has been published in this release.'},{topic:'partners',status:'not_assessed',scope:'No trading role is established by this pilot.'},{topic:'regulation',status:'not_assessed',scope:'No rule or compliance assessment has been loaded.'}],
receipt:{downloaded:1,parsed:1,rejected:0,published:1,command:'npm run ingest:pilot -- [optional saved FDA HTML receipt]'}});
writeFileSync('public/data/release.json',JSON.stringify(result,null,2)+'\n');
console.log(result.releaseId,result.receipt);
