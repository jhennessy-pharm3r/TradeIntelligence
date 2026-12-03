import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const pin='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',blob='a905b8a5634af826d7566effbf6dbbc53cd27248',path='data/tariff_catalog.json';
function project(d){
 if(d.htsRevision!=="2026 Revision 23"||d.htsPublished!=="2026-11-10"||d.classificationCatalogue.length!==149)throw Error("Unexpected tariff source snapshot");
 const rows=d.classificationCatalogue.map(r=>{if(!/^\d{4}\.\d{2}\.\d{4}$/.test(r.htsus)||!['29','30'].includes(r.chapter)||r.notMaterialIdentifier!==true)throw Error("Unexpected tariff row");const c=r.tariffColumns;return {code:r.htsus,chapter:r.chapter,description:r.description,general:c.column1General??null,special:c.column1Special??null,column2:c.column2??null,unit:c.unit??null};}).sort((a,b)=>a.code.localeCompare(b.code));
 if(new Set(rows.map(r=>r.code)).size!==149||rows.filter(r=>r.chapter==="29").length!==72||rows.filter(r=>r.chapter==="30").length!==77)throw Error("Tariff scope mismatch");
 return {edition:d.htsRevision,published:d.htsPublished,upstreamGenerated:d.generatedAt,scope:d.regulatoryScope,sources:d.sourceProvenance,rows};
}
const res=await fetch('https://raw.githubusercontent.com/jhennessy-pharm3r/ImportDemo/'+pin+'/'+path);assert(res.ok,'Pinned tariff catalogue unavailable');const b=Buffer.from(await res.arrayBuffer());assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),blob,'Tariff Git blob mismatch');const expected={schemaVersion:1,tier:'reviewed-upstream-reference',upstreamCommit:pin,upstreamBlob:blob,upstreamPath:path,...project(JSON.parse(b.toString('utf8')))};assert.deepEqual(JSON.parse(readFileSync('src/market/tariff-reference-data.json','utf8')),expected);console.log('TARIFF REFERENCE REPLAY VERIFIED 149 codes; upstream SHA-256 '+createHash('sha256').update(b).digest('hex'));
