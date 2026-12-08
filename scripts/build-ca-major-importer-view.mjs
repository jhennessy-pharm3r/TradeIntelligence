import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const categoryGrains = ['HS6','HS10','HS6 by reported origin'];
const geoGrains = ['By reported country','By listed city'];
const grains = [...categoryGrains,...geoGrains];
const knownCompany = new Set(['STAGO CANADA LTD./STAGO CANADA LTEE','STAGO CANADA LTD./STAGO CANADALTEE']);
const officialBase = 'https://ised-isde.canada.ca/site/ised/sites/default/files/documents/';
const gapKeys = new Set(['2015:HS6','2022:HS6 by reported origin']);
const ensure = (ok,reason) => { if(!ok) throw Error(reason); };
const pinUrl = url => typeof url==='string' && url.startsWith(officialBase) &&
  /^[a-z0-9_-]+\.(?:csv|xls|xlsx)$/i.test(url.slice(officialBase.length));
const pinHash = value => typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
const knownText = value => typeof value==='string' && value.trim()===value && value.length>0;

function normalizeGeography(receipt,pins){
  const cells=new Map();
  for(const c of receipt){
    const f=c.file, pin=pins[f], sourceKind=c.kind;
    const isCountry=/^majorimporters?bycountry$/.test(sourceKind);
    const isCity=/^majorimporters?bycity$/.test(sourceKind);
    const grain=isCountry?'By reported country':'By listed city';
    const key=c.year+':'+grain;
    const observed=pin?.captures;
    const current=Array.isArray(observed)?observed[0]:null;
    ensure((isCountry||isCity)&&Number.isInteger(c.year)&&c.year>=2012&&c.year<=2024&&!cells.has(key),'unexpected geography grain '+key);
    ensure(pin?.year===c.year&&pin.kind===sourceKind&&pin.paired&&pinUrl(pin.url)&&knownText(pin.resource)&&
      observed?.length===2&&JSON.stringify(observed[0])===JSON.stringify(observed[1])&&current?.[0]===200&&current[1]>0&&pinHash(current[2]),
      'missing paired geography original '+key);
    ensure(c.result&&Array.isArray(c.result.exact)&&typeof c.result.otherNameCandidates==='object'&&Object.keys(c.result.otherNameCandidates).length===0,
      'geography source not replayed or unmatched name candidates '+key);
    const locators=new Set();
    const rows=c.result.exact.map(row=>{
      ensure(Number.isSafeInteger(row.row)&&row.row>=2&&!locators.has(row.row),'duplicate or invalid geography locator '+key);
      locators.add(row.row);
      ensure(knownCompany.has(row.company)&&knownText(row.city)&&knownText(row.province),'invalid geography listing '+key);
      ensure(isCountry?knownText(row.reportedCountryGroup):row.reportedCountryGroup===null,'unjustified geography field '+key);
      return [null,row.company,row.city,row.province,row.reportedCountryGroup,c.worksheet,row.row];
    });
    cells.set(key,{year:c.year,grain,available:true,sourceUrl:pin.url,resource:pin.resource,rows});
  }
  ensure(cells.size===26,'missing one or more geography report files');
  return [...cells.values()];
}

export function buildMajorImporterView(batches,geography){
  const cells=new Map();
  for(const {receipt,pins} of batches) {
    ensure(receipt.publisher==='Innovation, Science and Economic Development Canada','unexpected publisher');
    for(const x of receipt.cohorts) {
      const year=x.year, grain=x.grain, key=year+':'+grain;
      ensure(Number.isInteger(year)&&year>=2012&&year<=2024&&categoryGrains.includes(grain)&&!cells.has(key),'duplicate or unexpected cell '+key);
      const file=x.filename??x.source, pin=pins[file];
      ensure(pin?.resource===x.resource&&pin.year===year&&pinUrl(pin.url)&&pinHash(pin.sha256),'unpinned or invalid origin '+key);
      const available=x.availability==='parsed';
      ensure(available?!gapKeys.has(key)&&pin.bytes>0:gapKeys.has(key)&&pin.bytes===0&&x.availability==='publisher-returned-empty-body','unexpected availability '+key);
      const sheets=x.worksheets??(x.facts?[x.facts]:[]);
      ensure(Array.isArray(sheets)&&(available?sheets.length>0:sheets.length===0),'invalid worksheet data '+key);
      const locators=new Set();
      const rows=sheets.flatMap(s=>{
        const rawSheet=s.worksheet??(s.encodingOrWorksheet==='utf-8-sig'||s.encodingOrWorksheet==='cp1252'?null:s.encodingOrWorksheet)??null;
        return s.matches.map(row=>{
          const locator=(rawSheet??'')+':'+row.row;
          ensure(Number.isSafeInteger(row.row)&&row.row>=2&&!locators.has(locator),'duplicate or invalid original locator '+key);
          locators.add(locator);
          ensure((grain==='HS10'?/^\d{10}$/:/^\d{6}$/).test(row.code)&&knownCompany.has(row.filedCompany)&&knownText(row.filedCity)&&knownText(row.filedProvince),'invalid filed record '+key);
          const byOrigin=grain==='HS6 by reported origin';
          ensure(byOrigin?knownText(row.reportedOriginBucket):!Object.hasOwn(row,'reportedOriginBucket'),'residual origin data across grains '+key);
          return [row.code,row.filedCompany,row.filedCity,row.filedProvince,row.reportedOriginBucket??null,rawSheet,row.row];
        });
      });
      cells.set(key,{year,grain,available,sourceUrl:pin.url,resource:x.resource,rows});
    }
  }
  ensure(cells.size===39,'missing one or more 2012–2024 report cells');
  const extra=geography?normalizeGeography(geography.receipt,geography.pins):[];
  return [...cells.values(),...extra].sort((a,b)=>b.year-a.year||grains.indexOf(a.grain)-grains.indexOf(b.grain));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,root='.',destination='src/ca-major-importer-view.json',flag]=process.argv;
  const batches=['g-ca-major-importer-history','g-ca-major-importer-evidence'].map(lane=>{
    const read=name=>JSON.parse(readFileSync(join(root,'lanes',lane,name),'utf8'));
    return {receipt:read('receipt.json'),pins:read('pins.json')};
  });
  const geo=file=>JSON.parse(readFileSync(join(root,'lanes','g-ca-major-importer-geography',file),'utf8'));
  const content=JSON.stringify(buildMajorImporterView(batches,{receipt:geo('receipt.json'),pins:geo('pins.json')}))+'\n';
  if(flag==='--check') ensure(readFileSync(destination,'utf8')===content,'projection differs from source receipts');
  else writeFileSync(destination,content);
}
