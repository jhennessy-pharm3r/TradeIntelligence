import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const check=(b,msg)=>{if(!b)throw Error(msg);};
const publishedName='DIAGNOSTICA STAGO UK LTD';
const safeUrl=value=>typeof value==='string'&&/^https:\/\/www\.uktradeinfo\.com\/media\/[a-z0-9]+\/[a-z0-9_-]+\.zip$/.test(value);
const validMonth=m=>/^20\d{2}(0[1-9]|1[012])$/.test(m);
const sha256=/^[0-9a-f]{64}$/;
const crc=/^[0-9a-f]{8}$/;
export function buildUkTraderView(receipt,pins,identity,history){
  check(identity.repeatExact&&identity.filedCompanyName===publishedName&&identity.matchingTraderId===96435&&
    identity.companiesHouseNumber==='05335357'&&sha256.test(identity.sha256),'unverified named trader identity');
  const pinned=new Map();
  for(const p of Object.values(pins)){
    check(p.repeatExact&&safeUrl(p.url)&&sha256.test(p.sha256)&&Number.isInteger(p.bytes)&&p.bytes>0&&!pinned.has(p.url),'invalid public release pin');
    pinned.set(p.url,p);
  }
  check(receipt.length===pinned.size,'missing pinned original archives');
  const months=new Map(),sourceUrls=new Set();
  for(const source of receipt){
    const p=pinned.get(source.url);
    check(p&&p.bytes===source.zipBytes&&p.sha256===source.zipSha256&&!sourceUrls.has(source.url),'mismatched original archive receipt');
    sourceUrls.add(source.url);
    for(const item of source.months){
      const key=item.role+':'+item.month;
      check(['import','export'].includes(item.role)&&validMonth(item.month)&&!months.has(key),'unexpected direction-month '+key);
      const fileYM=item.month.slice(2);
      check(item.fileName===item.role+'ers'+fileYM+'.txt'&&crc.test(item.crc32)&&Number.isSafeInteger(item.rowsScanned)&&item.rowsScanned>0,'invalid month member');
      const seen=new Set(),rows=[];
      for(const exact of item.exactCompanyRows) {
        check(exact.companyName===publishedName&&exact.companyPostcodeMatchesRegister&&Number.isInteger(exact.row)&&exact.row>=1,
          'unprocessable legal company observation '+key);
        for(const code of exact.codes){
          check(/^\d{8}$/.test(code)&&!seen.has(code),'invalid or duplicate eight-digit code '+key);
          seen.add(code);
          rows.push([code,exact.row]);
        }
      }
      months.set(key,{month:item.month,role:item.role,sourceUrl:source.url,member:item.fileName,partial:false,rows});
    }
  }
  const expected=new Set(['import','export'].flatMap(r=>[2025,2026].flatMap(y=>
    Array.from({length:y===2025?12:9},(_,n)=>r+':'+y+String(n+1).padStart(2,'0')))));
  check(months.size===expected.size&&[...months.keys()].every(k=>expected.has(k)),'incomplete reviewed Jan 2025–Sep 2026 member inventory');
  if(history){
    const oldKeys=new Set();
    check(Object.keys(history.receipts).length===21&&Object.keys(history.pins).length===21,'incomplete original archive list');
    for(const [filename,source] of Object.entries(history.receipts)){
      const pin=history.pins[filename];
      check(pin?.status==='paired'&&source.status==='paired'&&source.url===pin.url&&source.sha256===pin.sha256&&
        source.bytes===pin.bytes&&safeUrl(pin.url)&&sha256.test(pin.sha256),'historical archive state mismatch '+filename);
      for(const cell of source.members){
        const key=cell.role+':'+cell.month;
        const partial=cell.status==='partial-code-width';
        check(['import','export'].includes(cell.role)&&validMonth(cell.month)&&Number(cell.month.slice(0,4))>=2016&&
          Number(cell.month.slice(0,4))<=2024&&!months.has(key)&&!oldKeys.has(key)&&
          ['parsed','partial-code-width'].includes(cell.status),'unverified historical month '+key);
        const spellings=[cell.role+'ers'+cell.month.slice(2)+'.txt',cell.role+'ers'+cell.month.slice(2)+'..txt'];
        check(spellings.includes(cell.originalMember.toLowerCase())&&crc.test(cell.crc32)&&
          Number.isInteger(cell.validSourceRows)&&cell.validSourceRows>0,'unverified historical source row '+key);
        check(partial?(key==='import:201712'&&cell.partialCodeRows?.length===1&&cell.partialCodeRows[0].row===5436):
          cell.partialCodeRows?.length===0,'unexpected shorter-code status '+key);
        const seen=new Set(),rows=[];
        for(const row of cell.exactCompanyRows){
          check(row.filedName===publishedName&&row.matchesCurrentRegisteredPostcode&&Number.isSafeInteger(row.row)&&row.row>=1,
            'unverified historic company match '+key);
          for(const c of row.codes){
            check(/^\d{8}$/.test(c)&&!seen.has(c),'unsafe or repeated historical code '+key);
            seen.add(c);rows.push([c,row.row]);
          }
        }
        oldKeys.add(key);months.set(key,{month:cell.month,role:cell.role,sourceUrl:source.url,member:cell.originalMember,partial,rows});
      }
    }
    check(oldKeys.size===216,'not every 2016–2024 direction-month is accounted for');
  }
  return [...months.values()].sort((a,b)=>b.month.localeCompare(a.month)||a.role.localeCompare(b.role));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [,,root='.',dest='src/uk-hmrc-trader.json',flag]=process.argv;
  const read=f=>JSON.parse(readFileSync(join(root,'lanes/g-uk-stago-hmrc-trader-evidence',f),'utf8'));
  const old=f=>JSON.parse(readFileSync(join(root,'lanes/g-uk-stago-hmrc-trader-history',f),'utf8'));
  const history={pins:old('pins.json'),receipts:Object.assign({},...Array.from({length:9},(_,i)=>old('receipt-'+(2016+i)+'.json')))};
  const text=JSON.stringify(buildUkTraderView(read('receipt.json'),read('pins.json'),read('identity.json'),history))+'\n';
  if(flag==='--check')check(text===readFileSync(dest,'utf8'),'embedded named trader projection differs');
  else writeFileSync(dest,text);
}
