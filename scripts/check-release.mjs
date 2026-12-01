import {readFileSync} from 'node:fs';
import {validateRelease} from '../src/model.ts';
const r=validateRelease(JSON.parse(readFileSync('public/data/release.json','utf8')));
console.log('Validated public release',r.releaseId,r.receipt);
