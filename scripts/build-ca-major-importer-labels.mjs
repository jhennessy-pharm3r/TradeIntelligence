import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const assert=(ok,message)=>{if(!ok)throw Error(message);};
const allowedFile=/^https:\/\/ised-isde\.canada\.ca\/site\/ised\/sites\/default\/files\/documents\/cid-bdic-hs(?:6|10)description(?:20\d\d)?(?:_\d+)?\.(?:csv|xlsx|xls)$/;
export function buildImporterLabels(receipt,pins,cells){
  const wanted=new Map();
  for(const cell of cells){
    if(!cell.grain.startsWith('HS'))continue;
    const width=cell.grain==='HS10'?10:6;
    const key=cell.year+':'+width;
    if(!wanted.has(key))wanted.set(key,new Set());
    for(const [code] of cell.rows)wanted.get(key).add(code);
  }
  const dictionaries=new Map();
  for(const d of receipt){
    const key=d.year+':'+d.width, pin=pins[d.file];
    assert(Number.isSafeInteger(d.year)&&d.year>=2012&&d.year<=2024&&[6,10].includes(d.width)&&!dictionaries.has(key),'invalid dictionary edition '+key);
    assert(d.availability==='parsed'&&pin?.year===d.year&&pin.resource===d.resource&&pin.kind==='hs'+d.width+'description'&&
      pin.paired===true&&allowedFile.test(pin.url)&&pin.captures?.length===2&&
      JSON.stringify(pin.captures[0])===JSON.stringify(pin.captures[1])&&pin.captures[0][0]===200&&pin.captures[0][1]>0&&
      /^[a-f0-9]{64}$/.test(pin.captures[0][2]),'unverified dictionary '+key);
    const seen=new Set(), rows=new Set(), admitted=[];
    for(const entry of d.labels){
      const {code,filedEnglishDescription:label,originalRow:row}=entry;
      assert(wanted.get(key)?.has(code)&&!seen.has(code)&&!rows.has(row)&&typeof label==='string'&&label.trim()&&
        Number.isSafeInteger(row)&&row>=2,'ineligible or duplicate label '+key+':'+code);
      seen.add(code);rows.add(row);admitted.push([code,label,row]);
    }
    for(const code of d.unmatched){
      assert(wanted.get(key)?.has(code)&&!seen.has(code),'unmatched description crosses the exact cohort '+key+':'+code);
      seen.add(code);admitted.push([code,null,null]);
    }
    assert(seen.size===(wanted.get(key)?.size??0),'incomplete exact-code reconciliation '+key);
    dictionaries.set(key,[d.year,d.width,pin.url,d.worksheet,d.resource,admitted.sort(([a],[b])=>a.localeCompare(b))]);
  }
  assert(dictionaries.size===26,'missing pinned annual dictionary');
  return [...dictionaries.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,root='.',out='src/ca-major-importer-labels.json',flag]=process.argv;
 const from=file=>JSON.parse(readFileSync(join(root,'lanes/g-ca-major-importer-descriptions',file),'utf8'));
 const cells=JSON.parse(readFileSync(join(root,'src/ca-major-importer-view.json'),'utf8'));
 const result=JSON.stringify(buildImporterLabels(from('receipt.json'),from('pins.json'),cells))+'\n';
 if(flag==='--check')assert(result===readFileSync(out,'utf8'),'compiled category labels differ');
 else writeFileSync(out,result);
}
