import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {projectShipmentReceipt} from '../scripts/build-shipment-receipt-calendar.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const raw=read('lanes/g-trade-coverage-batch/shipment-receipt-runtime.json');
const frozen=JSON.parse(raw);

test('upstream monthly statuses and whole ZIP and member counts stay distinct from independent originals',()=>{
  assert.equal(createHash('sha256').update(raw).digest('hex'),'2d39f17eea01b56bad0447db2d9cc80814e82594345a3c17b22d7c43bda2c85c');
  assert.deepEqual(frozen.counts,{listedMonths:130,upstreamReceiptMonths:67,upstreamWholeZipMonths:66,
    upstreamMembersOnlyMonths:1,upstreamMemberReceipts:291,unknownMonths:63,independentlyReplayedShipmentMonths:0});
  assert.equal(new Set(frozen.months.map(x=>x.month)).size,130);
  assert.deepEqual(frozen.months[0],{month:'2016-01',status:'upstream_zip_and_members',memberReceipts:5});
  assert.deepEqual(frozen.months.at(-1),{month:'2026-10',status:'upstream_members_only',memberReceipts:4});
  for(const row of frozen.months)assert.deepEqual(Object.keys(row),['month','status','memberReceipts']);
  const unknown=frozen.months.filter(x=>x.status==='unknown');
  assert.equal(unknown.length,63);
  assert.equal(unknown[0].month,'2021-07');
  assert.equal(unknown.at(-1).month,'2026-09');
  assert.ok(unknown.every(x=>x.memberReceipts===null));
  assert.equal(frozen.months.reduce((n,x)=>n+(x.memberReceipts??0),0),291);
  assert.ok(frozen.months.every(x=>x.status!=='independently_replayed'));
});

function fixture(){
  const H='1'.repeat(64),counts=frozen.counts;
  const accepted=frozen.months.filter(x=>x.status!=='unknown');
  return {
    as_of:'2026-12-01',partial:true,required_month_count:counts.listedMonths,
    required_periods:frozen.months.map(x=>x.month),
    verified_month_count:counts.upstreamReceiptMonths,verified_months:accepted.map(x=>x.month),
    whole_zip_sha256_month_count:counts.upstreamWholeZipMonths,
    whole_zip_sha256_months:accepted.filter(x=>x.status==='upstream_zip_and_members').map(x=>x.month),
    missing_or_failed_months:frozen.months.filter(x=>x.status==='unknown').map(x=>x.month),
    unrelated_unused_field:'synthetic excluded metadata',
    archive_audits:accepted.map(x=>({month:x.month,manifest:{
      month:x.month,official_archive_url:'https://datadashboard.fda.gov/content/sdata/Shipment-Details-'+x.month+'.zip',
      archive_sha256:x.status==='upstream_zip_and_members'?H:undefined,
      source_members:Array.from({length:x.memberReceipts},(_,i)=>({member:`fixture-${i}`,crcValidated:true,
        sourceMemberCrc32:'00112233',sourceMemberCompressedSha256:H,sourceMemberUncompressedSha256:H})),
    }})),
  };
}
test('reuse allowlist drops source member names/digests, row provenance and anything not required for status',()=>{
  const projected=projectShipmentReceipt(fixture());
  assert.deepEqual(projected,frozen);
  assert.doesNotMatch(JSON.stringify(projected),/synthetic excluded metadata|fixture-0|00112233/);
});

test('calendar rejects skipped or tampered upstream evidence instead of turning it into known zero',()=>{
  let data=fixture();
  data.archive_audits[0].manifest.source_members[0].crcValidated=false;
  assert.throws(()=>projectShipmentReceipt(data),/member receipt/);
  data=fixture();
  data.archive_audits.push(data.archive_audits[0]);
  assert.throws(()=>projectShipmentReceipt(data),/duplicate archive/);
  data=fixture();
  data.verified_months.splice(0,1);
  assert.throws(()=>projectShipmentReceipt(data),/lists differ/);
  data=fixture();
  data.archive_audits.at(-1).manifest.archive_sha256='a'.repeat(64);
  assert.throws(()=>projectShipmentReceipt(data),/receipt counts/);
});

test('existing canonical shipment count and output stay unchanged',()=>{
  const release=read('public/data/release.json');
  assert.equal(createHash('sha256').update(release).digest('hex'),'ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9');
  const data=JSON.parse(release);
  assert.equal(data.claims.filter(c=>c.topic==='trade').length,2);
  assert.ok(data.claims.filter(c=>c.topic==='trade').every(c=>c.grain==='FDA refusal line'));
});
