import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const receipt=JSON.parse(readFileSync(new URL('lanes/d-j-ar-buenos-aires-tcoag/receipt.json',root),'utf8'));
const {illia:i,argerich:a}=receipt;
function witness(id){
  const {url,issue,pdfPages}=receipt.sources[id];
  return {url,issue,pdfPages};
}
const {heldLead,...illia}=i;
illia.proceedings=i.proceedings.map(({sourceKey,...fields})=>({...fields,source:witness(sourceKey)}));
const {sourceKey,...argerich}=a;
argerich.source=witness(sourceKey);
const expected=JSON.stringify({illia,argerich},null,2)+'\n';
const dst=new URL('src/organization-procurement/buenos-aires-tcoag.json',root);
if(process.argv.includes('--check')){
  if(readFileSync(dst,'utf8')!==expected)throw new Error('Buenos Aires reader does not match reviewable source facts');
}else writeFileSync(dst,expected);
