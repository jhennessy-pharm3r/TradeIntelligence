import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isReferenceRoute,referenceHref,parseReferenceRoute,normalizeCode,loadUsitcReference,selectReference,chapterLink} from '../src/usitc-reference.ts';

const packed=readFileSync(new URL('../lanes/k/usitc-reference.json.gz',import.meta.url));
const inline=(bytes=packed)=>'data:application/gzip;base64,'+bytes.toString('base64');

test('reader digest and bounded decompression accept the exact reviewed source asset',async()=>{
  const db=await loadUsitcReference(inline());
  assert.equal(db.editions.flatMap(e=>e.rows).length,470);
  for(const key of ['product_classification','origin_eligibility','duty_payable','shipment_facts'])assert.equal(db[key],null);
  const altered=Buffer.from(packed);altered[400]^=1;
  await assert.rejects(loadUsitcReference(inline(altered)),/Unverified reference bytes/);
  await assert.rejects(loadUsitcReference(inline(packed.subarray(0,-1))));
  await assert.rejects(loadUsitcReference('https://www.usitc.gov/unreviewed.json'));
});

test('edition and 10-digit code resolve only exact records; company filters aren’t lookup keys',async()=>{
  const db=await loadUsitcReference(inline());
  const one=selectReference(db,'2025HTSRev32','3822.19.00.30');
  assert.equal(one?.digits,'3822190030');
  assert.equal(one.pdf_statistical_row.page,18);
  assert.equal(chapterLink(db.documents.find(d=>d.id===one.pdf_statistical_row.source_id),18).endsWith('#page=18'),true);
  assert.equal(one.structured_comparison_columns.general.origin,'parent');
  assert.equal(one.structured_child_row.own_columns.general,null);
  for(const [edition,query] of [
    ['2025HTSRev32','3822.19.00'],['2025HTSRev32','00801'],['2025HTSRev32','3822..19.00.30'],
    ['Latest','3822190030'],['2025HTSRev32','3822999999'],['2025HTSRev32','Stago']])
    assert.equal(selectReference(db,edition,query),undefined);
  assert.equal(normalizeCode(' 3822.19.00.30 '),'3822190030');
  assert.equal(normalizeCode('3.82219e9'),null);
  const input={edition:'2025HTSRev32',code:'3822190030',returnHref:'#/trade?q=Tcoag&country=US'};
  assert.equal(isReferenceRoute(referenceHref(input)),true);
  assert.deepEqual(parseReferenceRoute(referenceHref(input)),input);
  assert.equal(isReferenceRoute('#/trade?q=tariff-reference'),false);
});
