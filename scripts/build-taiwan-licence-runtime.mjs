import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

// These exact two related supply keys stay in the government-source audit.
// They do not enter the public runtime as a result of the parent device join.
export const heldModels=new Set(['00973','00975']);
const root=new URL('../',import.meta.url);
const source=new URL('lanes/tw-stago-licence-tudid-20261208/source-projection.json',root);
const output=new URL('src/tw-licence-runtime.json',root);
const registerFields=['licence','ordinal','product','applicant','applicantBusinessId','manufacturer','issuedAsPrinted','expiryAsPrinted','cancellation','cancellationDate','manufacturerAddressAsPrinted','qsd','reviewDocumentId'];
const deviceFields=['licence','ordinal','chineseProduct','model','basicDi'];
const pick=(row,keys)=>Object.fromEntries(keys.map(k=>[k,row[k]]));
export function taiwanRuntime(data){
  return {
    registry:data.registry.map(x=>pick(x,registerFields)),
    products:data.products.filter(x=>!heldModels.has(x.model)).map(x=>pick(x,deviceFields)),
  };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const p=taiwanRuntime(JSON.parse(readFileSync(fileURLToPath(source),'utf8')));
  writeFileSync(output,JSON.stringify(p,null,2)+'\n');
}
