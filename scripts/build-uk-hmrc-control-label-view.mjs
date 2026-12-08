import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const monthPattern=/^20\d{2}(0[1-9]|1[0-2])$/;
const archivePattern=/^https:\/\/www\.uktradeinfo\.com\/media\/[a-z0-9]+\/[a-z0-9_-]+\.zip$/;
export function buildUkHmrcControlLabelView(receipt,pins,listings){
 const source=new Map(pins.map(p=>[p.year,p]));
 assert.equal(source.size,12);
 const months=new Map(receipt.controlMembers.map(m=>[m.month,m]));
 assert.equal(months.size,129);
 const wanted=new Set(listings.flatMap(c=>c.rows.map(([code])=>c.month+':'+code)));
 const labels=new Map(), grouped=new Map(), keys=new Set();
 for(const row of receipt.records){
  const key=row.month+':'+row.code, month=months.get(row.month), pin=source.get(row.sourceKey);
  assert.ok(monthPattern.test(row.month)&&/^\d{8}$/.test(row.code)&&wanted.has(key)&&!keys.has(key));
  assert.equal(row.status,'matched');assert.equal(row.sourceKeyNine,row.code+'0');
  assert.equal(row.field,27);assert.ok(Number.isSafeInteger(row.row)&&row.row>=2);
  assert.ok(month&&pin&&archivePattern.test(pin.url)&&/^[a-f0-9]{64}$/.test(pin.sha256));
  assert.equal(row.sourceKey,month.sourceKey);assert.equal(row.member,month.member);
  assert.equal(row.member.toUpperCase(),'SMKA12'+row.month.slice(2)+'.TXT');
  const label=receipt.labels[row.labelKey];
  assert.ok(typeof label==='string'&&label.trim()===label&&label.length>0);
  assert.equal(createHash('sha256').update(label).digest('hex').slice(0,20),row.labelKey);
  labels.set(row.labelKey,label);
  if(!grouped.has(row.month))grouped.set(row.month,[row.month,pin.url,row.member,[]]);
  grouped.get(row.month)[3].push([row.code,row.labelKey,row.row]);
  keys.add(key);
 }
 assert.equal(keys.size,wanted.size);
 assert.equal(keys.size,receipt.metrics.codeMonths);
 return {labels:Object.fromEntries(labels),months:[...grouped.values()]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [,,root='.',dest='src/uk-hmrc-control-labels.json',flag]=process.argv;
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const lane='lanes/g-uk-hmrc-control-labels/';
 const value=buildUkHmrcControlLabelView(read(lane+'receipt.json'),read(lane+'pins.json'),read('src/uk-hmrc-trader.json'));
 const text=JSON.stringify(value)+'\n';
 if(flag==='--check')assert.equal(text,readFileSync(dest,'utf8')); else writeFileSync(dest,text);
}
