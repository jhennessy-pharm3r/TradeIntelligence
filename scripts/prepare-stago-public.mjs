import {copyFileSync,mkdirSync,readFileSync,rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

// The only public input is the exact reviewed canonical Stago release.
// Do not copy the general public directory, even after an offline market ingest.
const root=fileURLToPath(new URL('..',import.meta.url));
const source=join(root,'public/data/release.json'),destination=join(root,'.stago-public');
const release=JSON.parse(readFileSync(source,'utf8'));
if(typeof release.releaseId!=='string'||!Array.isArray(release.claims)||!Array.isArray(release.sources))throw Error('Invalid canonical public release');
rmSync(destination,{recursive:true,force:true});
mkdirSync(join(destination,'data'),{recursive:true});
copyFileSync(source,join(destination,'data/release.json'));
console.log('Staged one public data asset: data/release.json');
