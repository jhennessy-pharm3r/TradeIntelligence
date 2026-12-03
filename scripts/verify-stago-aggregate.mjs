import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const pins={"data/regulated/stago_import_lines.json":"0e7982884e1ce2e8405874c49385819e25c6c80a","data/stago/historical/coverage.json":"457f48d9db536dbe2b28205ab81ca7213653e70b","data/regulated/stago_import_audit.json":"ac79491c2138b3ce666b69979763f6f9e6717b7c"};
const upstream='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b';
function project(raw,cov,audit){
  const check=(b,m)=>{if(!b)throw Error(m)};
  const periods=cov.verified_months,unknown=cov.missing_or_failed_months;
  check(periods.length===128&&unknown.join(',')==='2021-07,2025-03'&&cov.whole_zip_sha256_month_count===128,'Archive inventory differs');
  const member=new Map(),monthMap=new Map(),allDigests=new Set();
  for(const a of cov.archive_audits){
    const m=a.manifest;
    check(!monthMap.has(a.month)&&/^[0-9a-f]{64}$/.test(m.archive_sha256),'Invalid monthly source digest');
    const record={month:a.month,zipSha256:m.archive_sha256,sourceRows:0,exact:0,candidates:0,members:m.source_members.length};
    for(const w of m.source_members){
      const key=a.month+'/'+w.member;
      check(!member.has(key)&&w.crcValidated===true&&/^[0-9a-f]{64}$/.test(w.sourceMemberUncompressedSha256)&&Number.isSafeInteger(w.rows_scanned),'Invalid member receipt');
      member.set(key,w.sourceMemberUncompressedSha256);allDigests.add(w.sourceMemberUncompressedSha256);record.sourceRows+=w.rows_scanned;
    }
    monthMap.set(a.month,record);
  }
  check(member.size===556&&allDigests.size===555&&monthMap.size===128,'Member reconciliation failed');
  const ids=new Set(),payload=new Set(),entry=new Set(),exactPayload=new Set(),cube=new Map(),codeNames=new Map(),feiNames=new Map();
  const add=(m,k,n=1)=>m.set(k,(m.get(k)||0)+n);
  const safe=(s,f)=>typeof s==='string'&&s.trim()&&s.length<=250&&!/[\u0000-\u001f\u007f]|@|https?:\/\//i.test(s)?s.trim():f;
  for(const [isExact,rows] of [[true,raw.confirmed],[false,raw.review]]){
    for(const x of rows){
      const month=x.archive_month,witness=member.get(month+'/'+x.source_member);
      check(witness&&monthMap.has(month)&&x.match_type===(isExact?'confirmed_manufacturer_fei':'manufacturer_name_review')&&/^FDA-STAGO-[a-f0-9]{16}$/.test(x.evidence_id)&&!ids.has(x.evidence_id)&&Number.isSafeInteger(x.original_row_number)&&x.original_row_number>0,'Unexpected source row or duplicate evidence id');
      check(x.declared_manufacturer_only===true&&x.actual_importer_of_record_verified===false&&x.specific_commercial_product_verified===false&&x.material_contents_verified===false&&x.legal_htsus_ten_digit===null&&x.applicable_tariff_rate===null&&x.group_membership_at_record_date==='not_independently_established','Unexpected upstream assertion');
      ids.add(x.evidence_id);payload.add(witness+':'+x.original_row_number);entry.add(x.fda_entry_doc_line);
      if(isExact){
        const f=x.reported_manufacturer_fei,o=x.reported_origin_country,c=x.reported_fda_product_code,d=x.fda_disposition;
        check(/^\d{1,15}$/.test(f)&&/^[A-Z]{2}$/.test(o)&&/^[A-Z0-9]{3,20}$/.test(c)&&/^[A-Za-z /-]{1,79}$/.test(d),'Invalid aggregate dimension');
        exactPayload.add(witness+':'+x.original_row_number);
        add(cube,JSON.stringify([month,f,o,c,d]));
        if(!feiNames.has(f))feiNames.set(f,safe(x.reported_manufacturer_name,'FEI '+f));
        if(!codeNames.has(c))codeNames.set(c,safe(x.fda_product_code_description,c));
        monthMap.get(month).exact++;
      }else monthMap.get(month).candidates++;
    }
  }
  const months=[...monthMap.values()].sort((a,b)=>a.month.localeCompare(b.month));
  const rows=[...cube].map(([key,n])=>[...JSON.parse(key),n]).sort((a,b)=>JSON.stringify(a.slice(0,5)).localeCompare(JSON.stringify(b.slice(0,5))));
  const sum=(xs,k)=>xs.reduce((n,x)=>n+x[k],0);
  check(sum(months,'sourceRows')===audit.source_all_industry_rows_scanned&&sum(months,'exact')===audit.observed_confirmed_manufacturer_fei_line_rows&&sum(months,'candidates')===audit.separate_name_review_line_rows,'Aggregate totals mismatch');
  check(ids.size===15496&&payload.size===15461&&entry.size===15460&&rows.reduce((n,r)=>n+r[5],0)===sum(months,'exact'),'Pinned row count mismatch');
  const auditByMonth=new Map(audit.archive_audits.map(r=>[r.archive_month,r]));
  for(const m of months){
    const a=auditByMonth.get(m.month);
    check(a&&a.original_all_industries_csv_rows_scanned===m.sourceRows&&a.confirmed_fei_line_rows===m.exact&&a.name_review_line_rows===m.candidates&&a.archive_sha256===m.zipSha256,'Per-month audit mismatch '+m.month);
  }
  return {schemaVersion:1,upstreamCommit:'ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',tier:'reviewed-upstream',months,unknown,rows,labels:{fei:Object.fromEntries(feiNames),code:Object.fromEntries(codeNames)},audit:{archiveRows:ids.size,exact:sum(months,'exact'),candidates:sum(months,'candidates'),sourceRows:sum(months,'sourceRows'),distinctPayloadRows:payload.size,distinctEntryLineIds:entry.size,exactDistinctPayloadRows:exactPayload.size,memberReceipts:member.size,distinctMemberDigests:allDigests.size},scope:'Archive-scoped exact manufacturer-FEI selection against upstream Stago research identity set, not dated group ownership or physical shipments. Candidate counts are separate; no candidate identities or original row identifiers published.'};
}
const inputs=await Promise.all(Object.entries(pins).map(async ([path,expected])=>{
 let b;if(process.env.IMPORTDEMO_CHECKOUT)b=readFileSync(process.env.IMPORTDEMO_CHECKOUT+'/'+path);else{const r=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+upstream+'/'+path,{redirect:'error',signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('Source unavailable '+path);b=Buffer.from(await r.arrayBuffer());}
 assert.equal(createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex'),expected,'Git blob '+path);
 console.log('STAGO SOURCE SHA-256 '+path+' '+createHash('sha256').update(b).digest('hex'));
 return JSON.parse(b);
}));
const projection=JSON.stringify(project(...inputs))+'\n';
assert.equal(projection,readFileSync(new URL('../src/stago-history/runtime.json',import.meta.url),'utf8'),'Stago aggregate runtime differs from reviewed projection');
console.log('STAGO AGGREGATE VERIFIED '+JSON.stringify(JSON.parse(projection).audit));
