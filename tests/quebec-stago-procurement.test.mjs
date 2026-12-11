import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const json=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url)));

test('Québec notice projection joins only five exact archive matches and adds no canonical findings',()=>{
 const d=json('lanes/g-j-quebec-stago-procurement-reader/runtime.json');
 assert.deepEqual(d.scope,{jsonNoticeCount:18,jsonAwardCount:22,legacyNoticeCount:56,crossFormatMatches:5,browseNoticeCount:69,through:'2026-12-06',sourceStartYear:2009});
 assert.equal(d.notices.length,69);
 assert.equal(new Set(d.notices.map(x=>x.noticeNumber)).size,69);
 assert.equal(d.notices.reduce((n,x)=>n+x.awards.length,0),22);
 assert.deepEqual(d.notices.filter(x=>x.legacy.length&&x.awards.length).map(x=>x.noticeNumber).sort(),['1261704','1265163','1366789','1384944','1433204']);
 const a=d.notices.find(x=>x.noticeNumber==='20150752');
 assert.deepEqual(a.awards.map(x=>x.id),['20145749']);
 assert.deepEqual(a.awards[0].versions[0].amounts,[{field:'Award amount',cad:'115800.00'}]);
 for(const r of Object.values(d.sources)){assert.ok(r.url.startsWith('https://www.donneesquebec.ca/recherche/dataset/'));assert.match(r.sha256,/^[a-f0-9]{64}$/);}
 assert.equal(json('public/data/release.json').claims.length,122);
});

test('pinned source receipts reproduce the runtime projection byte-for-byte',()=>{
 const script=fileURLToPath(new URL('../lanes/g-j-quebec-stago-procurement-reader/project.py',import.meta.url));
 assert.match(execFileSync(process.env.PYTHON??'python3',[script,'--check'],{encoding:'utf8'}),/69 notice entries from 39 source packages/);
});
