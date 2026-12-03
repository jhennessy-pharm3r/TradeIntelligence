import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const upstream='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b';
export const periods=['2026-08','2026-09','2026-10'];
const pins={'2026-08':'233dd35af8851236223d21b2ee003a3ccd7d4993','2026-09':'ad766c04a9f156d7238431e173ed153bdafe139c','2026-10':'e5d5ea13c544c094a152704088343bd3d329a2bb'};
const productPin='9ad2c5fe560f36e0360d4321cee20dc18efc291b';
const overviewPin='fe4676e4830fd4a57c561e6812d4cf5e98b3586f';
const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const total=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const validNumber=n=>Number.isSafeInteger(n)&&n>=0;
const safeLabel=(x,fallback)=>typeof x==='string'&&x.trim()&&x.length<=250&&!/[\u0000-\u001f\u007f]|@|https?:\/\//i.test(x)?x.trim():fallback;
const rights='Factual aggregate counts, public FDA manufacturer identifiers and brief reported business/product labels only. No raw entries, filer details, addresses, contacts, third-party documents or applicant prose. FDA Data Dashboard public-transparency source; FDA website policy permits reuse of government material unless otherwise noted. Independently derived source status is not asserted.';
const official='https://datadashboard.fda.gov/content/sdata/';
const policy='https://www.fda.gov/about-fda/about-website/website-policies';
async function acquire(path,expected){
  const url='https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+upstream+'/'+path;
  let bytes;
  if(process.env.IMPORTDEMO_CHECKOUT)bytes=readFileSync(process.env.IMPORTDEMO_CHECKOUT+'/'+path);
  else{
    const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(60000)});
    if(!response.ok)throw Error('Pinned upstream unavailable: '+path+' '+response.status);
    bytes=Buffer.from(await response.arrayBuffer());
  }
  assert.equal(blob(bytes),expected,'Git blob mismatch '+path);
  return {data:JSON.parse(bytes),receipt:{path,url,gitBlob:expected,sha256:digest(bytes),bytes:bytes.length}};
}
export function projectMonth(doc,period){
  const {metadata:m,totals:t,linkCounts:links,manufacturerNames:names}=doc;
  assert.equal(m.period,period);assert.equal(m.sourceUrl,official+'Shipment-Details-'+period+'.zip');
  assert(Array.isArray(m.weeklySources)&&m.weeklySources.length>0);
  const weeks=new Set(m.weeklySources.map(w=>'W'+w.week));
  assert.equal(weeks.size,m.weeklySources.length);
  for(const w of m.weeklySources){
    assert(w.CRCValidated===true&&/^[a-f0-9]{64}$/.test(w.sourceCompressedSha256)&&/^[a-f0-9]{64}$/.test(w.sourceUncompressedSha256)&&/^[a-f0-9]{8}$/i.test(w.CRC32)&&validNumber(w.sourceRows)&&validNumber(w.selectedRows),'Incomplete upstream member receipt');
  }
  assert.equal(total(m.weeklySources,w=>w.sourceRows),t.sourceRows);
  assert.equal(total(m.weeklySources,w=>w.selectedRows),t.selectedRows);
  const seen=new Set(),feis=new Set(),codes=new Set(),origins=new Set(),byWeek=new Map(),byCompany=new Map(),byCode=new Map(),byOrigin=new Map(),byAction=new Map();
  const add=(map,k,n)=>map.set(k,(map.get(k)||0)+n);
  const rows=links.map(r=>{
    assert(Array.isArray(r)&&r.length===6);
    const [id,code,origin,action,week,n]=r;
    assert(/^FEI:\d{1,15}$/.test(id)&&/^[A-Z0-9]{3,20}$/.test(code)&&/^(55|56|57|6[0-6])/.test(code)&&/^[A-Z]{2}$/.test(origin)&&typeof action==='string'&&action.length<80&&weeks.has(week)&&Number.isSafeInteger(n)&&n>0,'Unsupported source intersection');
    const key=JSON.stringify(r.slice(0,5));assert(!seen.has(key),'Duplicate source intersection');seen.add(key);
    const fei=id.slice(4);feis.add(fei);codes.add(code);origins.add(origin);
    add(byWeek,week,n);add(byCompany,id,n);add(byCode,code,n);add(byOrigin,origin,n);add(byAction,action,n);
    return [fei,code,origin,action,week,n];
  });
  const compare=(actual,expected,label)=>{
    assert.equal(actual.size,Object.keys(expected).length,label+' key count');
    for(const [k,v] of actual)assert.equal(v,expected[k],label+' '+k);
  };
  compare(byCompany,doc.companyCounts,'Manufacturer counts');
  compare(byCode,doc.productCounts,'Product counts');
  compare(byOrigin,doc.origins,'Origin counts');
  compare(byAction,doc.actions,'Disposition counts');
  for(const w of m.weeklySources)assert.equal(byWeek.get('W'+w.week),w.selectedRows);
  assert.equal(total(rows,r=>r[5]),t.selectedRows);assert.equal(feis.size,t.FEIs);assert.equal(codes.size,t.fdaCodes);assert.equal(origins.size,t.countries);
  const companies=Object.fromEntries([...feis].sort().map(f=>[f,safeLabel(names['FEI:'+f]?.name,'Reported FEI '+f)]));
  return {period,sourceUrl:m.sourceUrl,sourceRows:t.sourceRows,selectedRows:t.selectedRows,groups:rows.length,companies,rows,weeklySources:m.weeklySources.map(w=>({week:w.week,archiveMember:w.archiveMember,sourceRows:w.sourceRows,selectedRows:w.selectedRows,compressedSha256:w.sourceCompressedSha256,uncompressedSha256:w.sourceUncompressedSha256,crc32:w.CRC32}))};
}
export async function build(){
  const [overview,products,...inputs]=await Promise.all([
    acquire('data/history/overview.json',overviewPin),acquire('data/history/master_products.json',productPin),
    ...periods.map(p=>acquire('data/history/'+p+'.json',pins[p]))
  ]);
  const months=inputs.map((x,i)=>projectMonth(x.data,periods[i]));
  const all=months.flatMap(m=>m.rows),codes=new Set(all.map(r=>r[1])),feis=new Set(all.map(r=>r[0])),origins=new Set(all.map(r=>r[2]));
  assert.equal(feis.size,overview.data.distinctCompanyIdentities);assert.equal(codes.size,overview.data.distinctFdaCodes);assert.equal(origins.size,overview.data.countryCount);
  for(const m of months){const ref=overview.data.archivePeriods.find(x=>x.period===m.period);assert.equal(m.sourceRows,ref.sourceRows);assert.equal(m.selectedRows,ref.selectedRows);}
  const labels=Object.fromEntries(products.data.filter(p=>codes.has(p.code)).map(p=>[p.code,safeLabel(p.description,p.code)]));
  assert.equal(Object.keys(labels).length,codes.size);
  const out='public/data';mkdirSync(out,{recursive:true});
  const files=months.map((m,i)=>{
    const body=JSON.stringify(m)+'\n',file='market-'+m.period+'.json';
    writeFileSync(out+'/'+file,body);
    const {companies,rows,...meta}=m;
    return {...meta,file,sha256:digest(Buffer.from(body)),input:inputs[i].receipt};
  });
  const index={schemaVersion:1,tier:'reviewed-upstream',upstream,source:'U.S. FDA Import Shipment Details',scope:'FDA code industries 55, 56, 57 and 60–66; excludes ambiguous industry 54. Counts are archive-scoped FDA product-line observations, not unique shipments.',rights,policy,portal:'https://www.fda.gov/about-fda/performance-data/fda-data-dashboard',periods:files,labels,labelInput:products.receipt,overviewInput:overview.receipt,totals:{sourceRows:total(months,m=>m.sourceRows),selectedRows:total(months,m=>m.selectedRows),groups:all.length,feis:feis.size,codes:codes.size,origins:origins.size}};
  writeFileSync(out+'/market-index.json',JSON.stringify(index)+'\n');
  console.log('MARKET PROJECTION VERIFIED '+JSON.stringify(index.totals));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await build();
