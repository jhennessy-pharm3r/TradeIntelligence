// Rebuild only from exact pinned ImportDemo bytes, never from a moving branch.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
export function project(raw,coverage){
  const check=(b,m)=>{if(!b)throw Error(m)};
  const columns=["id","entry","member","row","match","fei","manufacturer","code","description","origin","manufacturerCountry","arrival","submission","disposition","dispositionDate","port"];
  const periods=coverage.verified_months,unknown=coverage.missing_or_failed_months;
  check(periods.length===128&&unknown.join(",")==="2021-07,2025-03","Unexpected period inventory");
  check(coverage.whole_zip_sha256_month_count===128,"Incomplete archive receipt inventory");
  const members=coverage.archive_audits.flatMap(a=>a.manifest.source_members.map(m=>[a.month,m.member,m.sourceMemberUncompressedSha256,a.manifest.archive_sha256]));
  const memberIndex=new Map(members.map((m,i)=>[m[0]+"/"+m[1],i]));
  check(memberIndex.size===members.length&&members.every(m=>/^[a-f0-9]{64}$/.test(m[2])&&/^[a-f0-9]{64}$/.test(m[3])),"Invalid archive/member receipts");
  const ids=new Set(), payload=new Set(), entries=new Set(),byYear={},counts=[0,0];
  for(const [kind,items] of [[0,raw.confirmed],[1,raw.review]]){
    for(const x of items){
      const i=memberIndex.get(x.archive_month+"/"+x.source_member);
      check(i!==undefined&&periods.includes(x.archive_month),"No exact archive member: "+x.evidence_id);
      check(x.source_archive_url==="https://datadashboard.fda.gov/content/sdata/Shipment-Details-"+x.archive_month+".zip","Unexpected source URL");
      check(x.match_type===(kind===0?"confirmed_manufacturer_fei":"manufacturer_name_review"),"Unexpected match class");
      check(!ids.has(x.evidence_id)&&/^FDA-STAGO-[a-f0-9]{16}$/.test(x.evidence_id),"Duplicate or invalid evidence ID");
      check(Number.isSafeInteger(x.original_row_number)&&x.original_row_number>0,"Invalid source row");
      check(x.declared_manufacturer_only===true&&x.actual_importer_of_record_verified===false&&x.specific_commercial_product_verified===false&&x.material_contents_verified===false&&x.legal_htsus_ten_digit===null&&x.applicable_tariff_rate===null&&x.group_membership_at_record_date==="not_independently_established","Unsupported upstream assertion");
      const fields=[x.evidence_id,x.fda_entry_doc_line,i,x.original_row_number,kind,x.reported_manufacturer_fei,x.reported_manufacturer_name,x.reported_fda_product_code,x.fda_product_code_description,x.reported_origin_country,x.manufacturer_iso_country,x.arrival_date,x.submission_date,x.fda_disposition,x.disposition_date,x.port_district];
      check(fields.every((v,j)=>[2,3,4].includes(j)?Number.isSafeInteger(v):typeof v==="string"&&v.length>0),"Unexpected source field");
      ids.add(x.evidence_id);payload.add(members[i][2]+":"+x.original_row_number);entries.add(x.fda_entry_doc_line);counts[kind]++;
      (byYear[x.archive_month.slice(0,4)]??=[]).push(fields);
    }
  }
  check(counts[0]===13239&&counts[1]===2257&&ids.size===15496&&payload.size===15461&&entries.size===15460,"Pinned row reconciliation failed");
  check(raw.summary.observed_confirmed_manufacturer_fei_line_rows===counts[0]&&raw.summary.separate_name_review_line_rows===counts[1],"Summary mismatch");
  for(const rows of Object.values(byYear))rows.sort((a,b)=>a[2]-b[2]||a[3]-b[3]||String(a[0]).localeCompare(String(b[0])));
  return {meta:{version:1,upstreamCommit:"ea81fd570c6f4cadd8531dc827f17dcda5f76f5b",sourceBlob:"0e7982884e1ce2e8405874c49385819e25c6c80a",coverageBlob:"457f48d9db536dbe2b28205ab81ca7213653e70b",generatedAt:raw.summary.generated_at,periods,unknown,columns,members,counts:{archiveObservations:ids.size,feiMatches:counts[0],nameReview:counts[1],distinctPayloadRows:payload.size,distinctEntryLineIds:entries.size}},byYear};
}
const root=process.argv[2];
if(root){
  const read=(path,expected)=>{
    const data=readFileSync(resolve(root,path));
    const hash=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
    if(hash!==expected)throw Error('Git blob mismatch: '+path);
    return JSON.parse(data);
  };
  const p=project(read('data/regulated/stago_import_lines.json','0e7982884e1ce2e8405874c49385819e25c6c80a'),read('data/stago/historical/coverage.json','457f48d9db536dbe2b28205ab81ca7213653e70b'));
  const dir=new URL('../src/trade-lines/',import.meta.url);
  mkdirSync(dir,{recursive:true});
  const put=(name,x)=>writeFileSync(new URL(name,dir),JSON.stringify(x)+'\n');
  put('receipt.json',p.meta);
  for(const [year,rows] of Object.entries(p.byYear))put(year+'.json',rows);
}
