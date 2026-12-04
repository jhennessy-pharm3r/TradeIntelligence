import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file=name=>readFileSync(new URL('../docs/audits/'+name,import.meta.url));
const digest=raw=>createHash('sha256').update(raw).digest('hex');
const prior=file('stago-subsequent-code-original-receipt-2026-12-04.json');
const direct=file('stago-direct-application-original-receipt-2026-12-04.json');
const recovery=JSON.parse(file('stago-subsequent-code-recovery-2026-12-04.json'));

test('supplement the exact original FDA fields without rehosting the 30 source listing references',()=>{
  assert.equal(recovery.parentReceiptSha256,digest(prior));
  assert.equal(recovery.parentDirectReceiptSha256,digest(direct));
  assert.equal(recovery.publishedSiteRowsAdded,0);
  const rows=JSON.parse(prior).rows;
  const directById=new Map(JSON.parse(direct).rows.map(x=>[x.application,x.decision]));
  const [unresolved,added]=recovery.recoveries;
  assert.equal(recovery.recoveries.length,2);
  assert.equal(unresolved.subsequentFieldPresent,false);
  assert.deepEqual(unresolved.subsequentCodes,[]);
  assert.equal(unresolved.locators.subsequentCodesLine,null);
  assert.equal(added.subsequentFieldPresent,true);
  assert.deepEqual(added.subsequentCodes,['GGN','JIS']);
  const codes=new Map();
  for(const x of recovery.recoveries){
    assert.ok(rows.some(p=>p.application===x.application&&p.httpStatus===400));
    const decision=directById.get(x.application);
    assert.equal(x.decisionDate,decision.decisionDate);
    assert.equal(x.primaryCode,decision.productCode);
    assert.ok(!x.subsequentCodes.includes(x.primaryCode));
    assert.match(x.sourceSha256,/^[0-9a-f]{64}$/);
    assert.match(x.sourceUrl,/^https:\/\/www\.accessdata\.fda\.gov\//);
    assert.ok(!('references' in x)&&!('reportedFEI' in x));
    codes.set(x.application,new Set(x.subsequentCodes));
  }
  const projected=rows.flatMap(row=>row.references.map(ref=>({confirmed:codes.has(row.application)?codes.get(row.application).has(ref.reportedCode):ref.status==='source-declared-subsequent-code',id:ref.listingId})));
  assert.equal(new Set(projected.map(r=>r.id)).size,30);
  assert.equal(projected.filter(r=>r.confirmed).length,28);
  assert.deepEqual(recovery.summary,{distinctListingReferences:30,sourceDeclaredSubsequent:28,heldNoDeclaredSubsequentField:2});
});
