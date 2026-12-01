import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const compressed = process.env.USITC_REFERENCE_TEST_B64
  ? Buffer.from(process.env.USITC_REFERENCE_TEST_B64, 'base64')
  : readFileSync(new URL('../lanes/k/usitc-reference.json.gz', import.meta.url));
const artifact = JSON.parse(gunzipSync(compressed));

test('USITC references are an exact five-edition statistical scope, not product or shipment data', () => {
  assert.equal(artifact.scope.reference_only, true);
  assert.deepEqual(artifact.scope.headings, ['3822', '9018', '9027']);
  assert.equal(artifact.product_classification, null);
  assert.equal(artifact.origin_eligibility, null);
  assert.equal(artifact.duty_payable, null);
  assert.equal(artifact.shipment_facts, null);
  assert.equal(artifact.editions.length, 5);
  assert.equal(artifact.documents.length, 10);
  assert.equal(artifact.editions.flatMap(e => e.rows).length, 470);
  for (const e of artifact.editions) {
    assert.equal(e.rows.length, 94);
    assert.equal(new Set(e.rows.map(r=>r.digits)).size,94);
  }
});

test('every row resolves to its dated and hashed official PDF and structured edition', () => {
  const docs = new Map(artifact.documents.map(d => [d.id, d]));
  assert.equal(docs.size, 10);
  for (const e of artifact.editions) {
    assert.match(e.structured_source.url, /^https:\/\/www\.usitc\.gov\//);
    assert.match(e.structured_source.sha256, /^[0-9a-f]{64}$/);
    for (const row of e.rows) {
      const doc = docs.get(row.pdf_source_id);
      assert.ok(doc && doc.edition === e.id && doc.page_scope.includes(row.pdf_page));
      assert.match(doc.url,/^https:\/\/hts\.usitc\.gov\//);
      assert.match(doc.sha256,/^[0-9a-f]{64}$/);
      assert.match(row.digits,/^\d{10}$/);
      assert.equal(row.htsus.replaceAll('.',''),row.digits);
      for (const column of ['general','special','other']) {
        assert.ok(Number.isSafeInteger(row.structured_columns[column].json_row_index));
      }
    }
  }
});

test('blank special column and structured parent inheritance stay explicit', () => {
  const rev = artifact.editions.find(e => e.id === '2026HTSRev23');
  const direct = rev.rows.find(r => r.digits === '3822110000');
  const viaParent = rev.rows.find(r => r.digits === '3822190030');
  assert.equal(direct.json_parent_hts8, null);
  assert.equal(direct.structured_columns.general.text,direct.json_printed_columns.general);
  assert.equal(viaParent.json_printed_columns.general,null);
  assert.equal(viaParent.structured_columns.general.text,viaParent.json_parent_columns.general);
  assert.equal(viaParent.published_columns.special,null);
});

test('all source comparison differences reconcile by edition with original text preserved', () => {
  for (const e of artifact.editions) {
    const s=artifact.benchmark.dated_source_checks.find(x=>x.edition===e.id);
    const annotations=e.rows.flatMap(r=>r.print_annotations??[]);
    const issues=e.rows.flatMap(r=>r.source_differences??[]);
    assert.equal(s.compared_slots,282);
    assert.equal(s.endnote_matches,annotations.length);
    assert.equal(s.raw_differences,annotations.length+issues.length);
    assert.equal(s.unresolved_differences.length,issues.length);
    for (const row of e.rows) for(const a of row.print_annotations??[]) {
      assert.match(a.pdf_note_marker,/^\d{1,2}$/);
      assert.ok(row.published_columns[a.column].includes(a.pdf_note_marker+'/'));
      assert.match(a.json_endnote,/^See /i);
      assert.ok(a.pdf_note_page>0);
    }
  }
  assert.deepEqual(artifact.benchmark.dated_source_checks.map(x=>x.endnote_matches),[71,71,71,0,0]);
  assert.ok(artifact.benchmark.dated_source_checks.every(x=>x.unresolved_differences.length===0));
  assert.equal(artifact.benchmark.current_source_column_comparisons,282);
  assert.equal(artifact.benchmark.mismatches,0);
});
