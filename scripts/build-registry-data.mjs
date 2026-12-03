import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',base='https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+pin+'/';
const sha=b=>createHash('sha256').update(b).digest('hex');
async function input(path,blob){
 const bytes=process.env.IMPORTDEMO_CHECKOUT?readFileSync(process.env.IMPORTDEMO_CHECKOUT+'/'+path):Buffer.from(await (async()=>{const r=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(90000)});assert(r.ok,'Pinned registry input unavailable');return r.arrayBuffer();})());
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),blob);
 return {data:JSON.parse(bytes),receipt:{path,blob,sha256:sha(bytes),url:base+path,bytes:bytes.length}};
}
const [idx,manifest]=await Promise.all([input('data/registries/ndc_index.json','cf7194f820110b44f7480286488a786393c5d073'),input('data/registries/manifest.json','2a8cdeb0ab05dbaca355960606b5ca61549adc12')]);
const seen=new Set(),feis=new Set(),apps=new Set(),orange=new Set();
const safe=v=>{assert(typeof v==='string'&&v.length<=250&&!/[\u0000-\u001f\u007f]|https?:\/\/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/i.test(v));return v;};
const rows=idx.data.map(r=>{
 assert(/^\d{4,6}-\d{1,4}$/.test(r.productNdc)&&/^FEI:\d{1,15}$/.test(r.companyId)&&!seen.has(r.productNdc));seen.add(r.productNdc);feis.add(r.companyId);
 assert(typeof r.drugsFdaConfirmedApplication==='boolean'&&typeof r.orangeBookApplicationListed==='boolean'&&Array.isArray(r.ingredientNames));
 if(r.drugsFdaConfirmedApplication){assert(r.application);apps.add(r.application);}
 if(r.orangeBookApplicationListed){assert(r.application);orange.add(r.application);}
 return [r.productNdc,safe(r.brandName),safe(r.genericName),safe(r.labelerName),r.companyId.slice(4),safe(r.application),safe(r.marketingCategory),safe(r.dosageForm),r.ingredientNames.map(safe),r.drugsFdaConfirmedApplication,r.orangeBookApplicationListed];
});
const counts=manifest.data.counts;
assert.equal(rows.length,counts.ndcProductNameMatched);assert.equal(feis.size,counts.companyNameMatched);assert.equal(apps.size,counts.matchedNdcApplications);assert.equal(orange.size,counts.matchedOrangeBookApplications);
const sources=Object.fromEntries(Object.entries(manifest.data.meta.sources).map(([k,s])=>[k,{url:s.url,zipSHA256:s.zipSHA256,zipCRC32:s.zipCRC32,records:s.records,exportDate:s.exportDate,license:s.meta.license}]));
const out={schemaVersion:1,tier:'reviewed-upstream-registry',upstream:pin,asOf:manifest.data.meta.manifestAsOf,scope:'NDC product records in the upstream exact normalized labeler-name candidate selection. Not a complete NDC universe. The candidate FEI is not a verified NDC manufacturer or shipment association.',counts,sources,inputs:[idx.receipt,manifest.receipt],rows};
mkdirSync('public/data',{recursive:true});writeFileSync('public/data/market-ndc-index.json',JSON.stringify(out)+'\n');
console.log('REGISTRY PROJECTION VERIFIED '+JSON.stringify({rows:rows.length,candidateFeis:feis.size,applications:apps.size,orangeBookApplications:orange.size}));
