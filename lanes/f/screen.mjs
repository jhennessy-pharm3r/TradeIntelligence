import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {screen} from './engine.mjs';
export {dataset,screen} from './engine.mjs';

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(screen(JSON.parse(readFileSync(0,'utf8'))),null,2));}
  catch(error){console.error('Could not screen input: '+error.message);process.exitCode=2;}
}
