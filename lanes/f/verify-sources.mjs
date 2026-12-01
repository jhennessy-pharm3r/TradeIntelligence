import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { dataset } from './screen.mjs';

const directory=process.argv[2];
if(!directory||process.argv.slice(3).some(flag=>flag!=='--fetch')){
  console.error('Usage: node lanes/f/verify-sources.mjs <local-directory> [--fetch]');
  process.exit(2);
}
mkdirSync(directory,{recursive:true});
const match={
  'f-cfr-807-3':[/in effect on 11\/27\/2026/i,/Initial importer[\s\S]{0,60}means any importer who furthers the marketing/i,/Wholesale distributor[\s\S]{0,60}means/i,/Person who imports or offers for import[\s\S]{0,100}means/i],
  'f-cfr-807-20':[/in effect on 11\/27\/2026/i,/submitting the name and address of the manufacturer/i,/prepared to submit, when requested by FDA/i,/shall not pertain to any person who acts as a wholesale distributor/i,/Repackages or relabels a device/i],
  'f-cfr-807-39':[/in effect on 11\/27\/2026/i,/does not in any way denote approval/i],
  'f-fda-roles':[/11\/19\/2026/,/Initial Importer/i,/Identify manufacturers/i,/Wholesale Distributor/i,/Person Who Imports or Offers for Import/i],
  'f-fr-2012':[/This final rule is effective October 1, 2012/i,/Acts as an initial importer/i]
};
const hash=x=>createHash('sha256').update(x).digest('hex');
// Match the entire HTML body after only the reviewed per-response volatile attributes.
const canonical=s=>s.replace(/\bnonce="[^"]*"/g,'nonce=""')
  .replace(/(email-protection#|data-cfemail=")[0-9a-f]+/gi,'$1');
const accepted=[],rejected=[];
for(const s of dataset.source_documents){
  try{
    const file=join(directory,s.filename);
    const b=process.argv.includes('--fetch') ? execFileSync('curl',['-fsSL','--connect-timeout','8','--max-time','30',s.url],{maxBuffer:2e6}) : readFileSync(file);
    if(process.argv.includes('--fetch'))writeFileSync(file,b);
    const sha256=hash(b);
    const html=b.toString('utf8');
    const canonicalSha256=hash(canonical(html));
    const plain=html.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/\s+/g,' ');
    if(!match[s.id]?.every(m=>m.test(plain)))throw Error('Source marker missing: '+match[s.id]?.find(m=>!m.test(plain)));
    if(canonicalSha256!==s.canonical_html_sha256)throw Error('Canonical HTML SHA-256 drift: '+canonicalSha256);
    accepted.push({sourceId:s.id,bytes:b.length,sha256,canonicalSha256,originalBytesMatch:sha256===s.sha256});
  }catch(e){rejected.push({sourceId:s.id,reason:e.message});}
}
console.log(JSON.stringify({attempted:dataset.source_documents.length,accepted,rejected},null,2));
if(rejected.length)process.exitCode=1;
