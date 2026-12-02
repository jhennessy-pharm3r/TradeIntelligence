import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const pin={
  repo:'https://github.com/jhennessy-pharm3r/ImportDemo',
  commit:'d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf',
  path:'data/stago/historical/coverage.json',
  sha256:'523b911ed7246feed527dd28ad0c5488a11e3fd47e0f3355492634f5ae9b39a8',
};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=value=>typeof value==='string'&&/^[0-9a-f]{64}$/.test(value);
function requireCheck(value,message){if(!value)throw Error(message);}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const listed=Array.from({length:130},(_,i)=>String(2016+Math.floor(i/12))+'-'+String(i%12+1).padStart(2,'0'));

export function projectShipmentReceipt(source){
  requireCheck(source.as_of==='2026-12-01'&&source.partial===true&&source.required_month_count===130&&
    equal(source.required_periods,listed),'Unreviewed upstream date or month denominator');
  const audit=new Map();
  for(const {month,manifest:m} of source.archive_audits){
    requireCheck(listed.includes(month)&&!audit.has(month)&&m.month===month,'Unlisted or duplicate archive receipt');
    requireCheck(m.official_archive_url==='https://datadashboard.fda.gov/content/sdata/Shipment-Details-'+month+'.zip',
      'Receipt does not name its exact official source');
    let members=new Set();
    requireCheck(Array.isArray(m.source_members)&&m.source_members.length>0,'No upstream member receipts');
    for(const member of m.source_members){
      requireCheck(typeof member.member==='string'&&member.member!==''&&!members.has(member.member)&&
        member.crcValidated===true&&typeof member.sourceMemberCrc32==='string'&&/^[A-Fa-f0-9]{8}$/.test(member.sourceMemberCrc32)&&
        digest(member.sourceMemberUncompressedSha256)&&digest(member.sourceMemberCompressedSha256),
        'Missing or duplicate upstream member receipt');
      members.add(member.member);
    }
    requireCheck(m.archive_sha256===undefined||digest(m.archive_sha256),'Malformed upstream whole-ZIP digest');
    audit.set(month,{month,status:m.archive_sha256?'upstream_zip_and_members':'upstream_members_only',memberReceipts:members.size});
  }
  const receipts=listed.filter(month=>audit.has(month));
  const missing=listed.filter(month=>!audit.has(month));
  const whole=receipts.filter(month=>audit.get(month).status==='upstream_zip_and_members');
  const memberOnly=receipts.filter(month=>!whole.includes(month));
  const memberReceipts=[...audit.values()].reduce((n,r)=>n+r.memberReceipts,0);
  requireCheck(receipts.length===source.verified_month_count&&receipts.length===67&&whole.length===source.whole_zip_sha256_month_count&&
    whole.length===66&&missing.length===63&&memberReceipts===291&&equal(memberOnly,['2026-10']),
    'Upstream receipt counts or expected sole member-only month changed');
  requireCheck(equal(receipts,source.verified_months)&&equal(missing,source.missing_or_failed_months)&&
    equal(whole,source.whole_zip_sha256_months),'Explicit upstream lists differ from receipt-derived bins');
  return {
    schemaVersion:1,
    scope:'importdemo_upstream_archive_receipt_only',
    upstream:{...pin,reportedAsOf:source.as_of},
    counts:{listedMonths:listed.length,upstreamReceiptMonths:receipts.length,upstreamWholeZipMonths:whole.length,
      upstreamMembersOnlyMonths:memberOnly.length,upstreamMemberReceipts:memberReceipts,
      unknownMonths:missing.length,independentlyReplayedShipmentMonths:0},
    months:listed.map(month=>audit.get(month)??{month,status:'unknown',memberReceipts:null}),
  };
}

export function replayShipmentReceipt(upstreamGit){
  const raw=execFileSync('git',['-C',upstreamGit,'show',pin.commit+':'+pin.path],{maxBuffer:2_000_000});
  requireCheck(sha(raw)===pin.sha256,'Pinned upstream coverage bytes do not match');
  return projectShipmentReceipt(JSON.parse(raw));
}

export const outPath=fileURLToPath(new URL('../lanes/g-trade-coverage-batch/shipment-receipt-runtime.json',import.meta.url));
export function encoded(value){return JSON.stringify(value,null,2)+'\n';}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const [command,upstreamGit]=process.argv.slice(2);
  if(!upstreamGit||!['--check','--write'].includes(command))throw Error('Use --check or --write with local pinned ImportDemo Git checkout');
  const text=encoded(replayShipmentReceipt(upstreamGit));
  if(command==='--write')writeFileSync(outPath,text);
  else requireCheck(text===readFileSync(outPath,'utf8'),'Committed shipment receipt projection differs');
}
