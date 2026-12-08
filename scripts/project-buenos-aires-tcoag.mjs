import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const receipt=JSON.parse(readFileSync(new URL('lanes/d-j-ar-buenos-aires-tcoag/receipt.json',root),'utf8'));
const {illia:i,argerich:a}=receipt;
const followup=JSON.parse(readFileSync(new URL('lanes/d-j-ar-illia-2021-award/receipt.json',root),'utf8'));
const loan=i.proceedings.find(x=>x.tenderId===followup.procurement.tender&&x.actId===followup.equipment.existingAct);
if(!loan||i.displaySerial!==followup.equipment.existingAnalyzerSerial||followup.scope.awardCount!==1)throw new Error('Illia supply award must attach to the one existing tender and analyzer');
const {act,actDate,publicationDate,issue,operativePage,source}=followup.award;
const relatedAward={act,actDate,publicationDate,issue,operativePage,url:source.replace(/#page=\d+$/,'#page='+operativePage),amountMinor:followup.procurement.amountMinor,lineCount:followup.preliminary.lines.length};
function witness(id){
  const {url,issue,pdfPages}=receipt.sources[id];
  return {url,issue,pdfPages};
}
const {heldLead,...illia}=i;
illia.proceedings=i.proceedings.map(({sourceKey,...fields})=>({...fields,source:witness(sourceKey),...(fields.actId===loan.actId?{relatedAward}:{})}));
const {sourceKey,...argerich}=a;
argerich.source=witness(sourceKey);
const expected=JSON.stringify({illia,argerich},null,2)+'\n';
const dst=new URL('src/organization-procurement/buenos-aires-tcoag.json',root);
if(process.argv.includes('--check')){
  if(readFileSync(dst,'utf8')!==expected)throw new Error('Buenos Aires reader does not match reviewable source facts');
}else writeFileSync(dst,expected);
