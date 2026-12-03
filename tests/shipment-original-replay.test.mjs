import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('offline original FDA archive verifier passes exact projection pin and synthetic integrity, locator and current-rule regressions',()=>{
  const lane=fileURLToPath(new URL('../lanes/g-shipment-original-replay/',import.meta.url));
  const run=spawnSync('python3',['-B','-m','unittest','discover','-s',lane,'-v'],{encoding:'utf8'});
  assert.ifError(run.error);
  assert.equal(run.status,0,run.stdout+'\n'+run.stderr);
  assert.match(run.stderr,/Ran 17 tests/);
});
