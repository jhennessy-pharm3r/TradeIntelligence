import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const receiptPath=new URL('../lanes/k-i-ft900-jan-sep-2025/receipt.json',import.meta.url);
const runtimePath=new URL('../src/ft900-jan-sep-2025.runtime.json',import.meta.url);
const expected='c6c988fd2a657d1e959dad36f2feee418ad78b5d9102bf8213466ae3b4829638';
const months=Array.from({length:9},(_,i)=>`2025-0${i+1}`);
const bytes=readFileSync(receiptPath);
if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Reviewed January–September 2025 FT900 receipt fingerprint differs');
const receipt=JSON.parse(bytes);
if(receipt.issues.length!==months.length)throw Error('Unexpected January–September 2025 cohort length');
const output=receipt.issues.map((issue,i)=>{
  const month=months[i];
  const [p,x]=issue.sources;
  const pdfPageMatch=/^PDF page (\d+), Exhibit 8 Part A;/.exec(p.locator);
  const xlsxRange=/^Sheet 8, (A\d+:G\d+);/.exec(x.locator);
  const notice=issue.annualRevisionNoticePdfPage;
  if(issue.issuePeriod!==month||issue.sources.length!==2||p.format!=='PDF'||x.format!=='XLSX'||
    !pdfPageMatch||!xlsxRange||issue.columns.length!==6||issue.periodGrain!=='year-to-date'||
    (month==='2025-04'?notice!==5:notice!==undefined))throw Error('Unexpected January–September 2025 FT900 scope');
  return {
    item:receipt.scope.item,
    statisticalMonth:issue.issuePeriod,
    releaseDate:issue.issued,
    releaseIds:issue.releaseIds,
    publishers:receipt.scope.publishers,
    periodGrain:issue.periodGrain,
    ...(notice!==undefined?{annualRevisionNoticePdfPage:notice}:{}),
    seasonallyAdjusted:true,
    unit:receipt.scope.units,
    accountingBasis:'Census basis (not balance of payments)',
    valuationBasis:receipt.scope.valuation.replace(/\.$/,''),
    periods:issue.columns.map(({label,period,value},column)=>({
      printedLabel:label,value,
      ...((column<2&&period)?{period}:{}),
      ...(label.endsWith('(R)')?{revisedMarkerPrinted:true}:{}),
    })),
    pdf:{url:p.url,sha256:p.sha256,exhibit:8,part:'A',section:'Seasonally Adjusted (by Commodity/Service)',pdfPage:Number(pdfPageMatch[1])},
    xlsx:{url:x.url,sha256:x.sha256,sheet:'8',cells:xlsxRange[1]},
  };
});
const serialized=JSON.stringify(output,null,2)+'\n';
if(process.argv.includes('--check')){
  if(readFileSync(runtimePath,'utf8')!==serialized)throw Error('January–September 2025 FT900 displayed projection differs from original receipt');
  console.log('January–September 2025 FT900: 9 exact reference-only issues');
}else process.stdout.write(serialized);
