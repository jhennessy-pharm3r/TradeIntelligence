import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const receiptPath=new URL('../lanes/k-i-ft900-q4-2025/receipt.json',import.meta.url);
const runtimePath=new URL('../src/ft900-q4-2025.runtime.json',import.meta.url);
const expected='5c253b8377a51a44ad878c8a7747579d6df0b0ed596b752c387f1c80d05af9c5';
const cutoffs=[
  {month:'2025-10',ids:['CB 26-03','BEA 26-01'],pdfPage:23,cells:'A111:G111'},
  {month:'2025-11',ids:['CB 26-18','BEA 26-07'],pdfPage:22,cells:'A89:G89'},
  {month:'2025-12',ids:['CB 26-31','BEA 26-09'],pdfPage:25,cells:'A87:G87'},
];
const bytes=readFileSync(receiptPath);
if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Reviewed Q4 FT900 receipt fingerprint differs');
const receipt=JSON.parse(bytes);
if(receipt.issues.length!==cutoffs.length)throw Error('Unexpected Q4 cohort length');
const output=receipt.issues.map((issue,i)=>{
  const {month,ids,pdfPage,cells}=cutoffs[i];
  const [p,x]=issue.sources;
  if(issue.issuePeriod!==month||issue.sources.length!==2||p.format!=='PDF'||x.format!=='XLSX'||
    !p.locator.startsWith('PDF page '+pdfPage+', Exhibit 8 Part A;')||
    !x.locator.startsWith('Sheet 8, '+cells+';')||issue.columns.length!==6)throw Error('Unexpected Q4 FT900 scope');
  return {
    item:receipt.scope.item,
    statisticalMonth:issue.issuePeriod,
    releaseDate:issue.issued,
    releaseIds:ids,
    publishers:receipt.scope.publishers,
    periodGrain:issue.periodGrain,
    seasonallyAdjusted:true,
    unit:receipt.scope.units,
    accountingBasis:'Census basis (not balance of payments)',
    valuationBasis:receipt.scope.valuation.replace(/\.$/,''),
    periods:issue.columns.map(({label,period,value},column)=>({
      printedLabel:label,value,
      ...((column<2&&period)?{period}:{}),
      ...(label.endsWith('(R)')?{revisedMarkerPrinted:true}:{}),
    })),
    pdf:{url:p.url,sha256:p.sha256,exhibit:8,part:'A',section:'Seasonally Adjusted (by Commodity/Service)',pdfPage},
    xlsx:{url:x.url,sha256:x.sha256,sheet:'8',cells},
  };
});
const serialized=JSON.stringify(output,null,2)+'\n';
if(process.argv.includes('--check')){
  if(readFileSync(runtimePath,'utf8')!==serialized)throw Error('Q4 FT900 displayed projection differs from original receipt');
  console.log('Q4 FT900: 3 exact reference-only issues');
}else process.stdout.write(serialized);
