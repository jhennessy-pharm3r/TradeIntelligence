import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const compressed = process.env.USITC_REFERENCE_TEST_B64
  ? Buffer.from(process.env.USITC_REFERENCE_TEST_B64, 'base64')
  : readFileSync(new URL('../lanes/k/usitc-reference.json.gz', import.meta.url));
const artifact = JSON.parse(gunzipSync(compressed));

test('USITC references are an exact five-edition statistical scope, not product or shipment data', () => {
  assert.equal(artifact.schema_version,"0.2");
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
      const doc = docs.get(row.pdf_statistical_row.source_id);
      assert.ok(doc && doc.edition === e.id && doc.page_scope.includes(row.pdf_statistical_row.page));
      assert.equal(row.pdf_statistical_row.htsus,row.htsus);
      assert.equal(row.pdf_parent_rate_row.htsus,row.hts8);
      assert.equal(row.pdf_parent_rate_row.source_id,doc.id);
      assert.ok(doc.page_scope.includes(row.pdf_parent_rate_row.page));
      assert.ok(Number.isFinite(row.pdf_parent_rate_row.cell_locator.anchor_y));
      assert.ok(!Object.hasOwn(row,'published_columns'));
      assert.ok(!Object.hasOwn(row,'verified_against_structured_edition'));
      assert.equal(row.structured_child_row.htsus,row.htsus);
      assert.match(doc.url,/^https:\/\/hts\.usitc\.gov\//);
      assert.match(doc.sha256,/^[0-9a-f]{64}$/);
      assert.match(row.digits,/^\d{10}$/);
      assert.equal(row.htsus.replaceAll('.',''),row.digits);
      for (const column of ['general','special','other']) {
        const result=row.structured_comparison_columns[column];
        const src=result.origin==='parent'?row.structured_parent_row:row.structured_child_row;
        assert.ok(Number.isSafeInteger(result.row_index));
        assert.equal(result.source_code,src.htsus);
        assert.equal(result.row_index,src.row_index);
        assert.equal(result.text,src.own_columns[column]);
        assert.equal(result.origin==='blank',result.text===null);
      }
    }
  }
});

test('blank special column and structured parent inheritance stay explicit', () => {
  const rev = artifact.editions.find(e => e.id === '2026HTSRev23');
  const direct = rev.rows.find(r => r.digits === '3822110000');
  const viaParent = rev.rows.find(r => r.digits === '3822190030');
  assert.equal(direct.structured_parent_row, null);
  assert.equal(direct.structured_comparison_columns.general.text,direct.structured_child_row.own_columns.general);
  assert.equal(viaParent.structured_child_row.own_columns.general,null);
  assert.equal(viaParent.structured_comparison_columns.general.text,viaParent.structured_parent_row.own_columns.general);
  assert.equal(viaParent.pdf_parent_rate_row.published_columns.special,null);
});

test('2025 Rev32 3822.19.00.30 preserves parent rates and independent child blank', () => {
  const rev=artifact.editions.find(e=>e.id==='2025HTSRev32');
  const row=rev.rows.find(r=>r.htsus==='3822.19.00.30');
  assert.equal(row.pdf_statistical_row.htsus,'3822.19.00.30');
  assert.equal(row.pdf_statistical_row.page,18);
  assert.equal(row.pdf_statistical_row.row_y,276.05);
  assert.equal(row.pdf_parent_rate_row.htsus,'3822.19.00');
  assert.equal(row.pdf_parent_rate_row.page,18);
  assert.equal(row.pdf_parent_rate_row.cell_locator.anchor_y,220.65);
  assert.deepEqual(row.pdf_parent_rate_row.published_columns,{general:'Free',other:'25%',special:null});
  assert.equal(row.structured_child_row.own_columns.special,null);
  assert.equal(row.structured_child_row.raw_own_columns.special,'');
  assert.equal(row.structured_comparison_columns.special.origin,'blank');
  assert.equal(row.structured_comparison_columns.special.source_code,'3822.19.00.30');
  assert.equal(row.structured_comparison_columns.general.origin,'parent');
  assert.equal(row.structured_comparison_columns.general.source_code,'3822.19.00');
  assert.equal(row.structured_comparison_columns.other.source_code,'3822.19.00');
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
      assert.ok(row.pdf_parent_rate_row.published_columns[a.column].includes(a.pdf_note_marker+'/'));
      assert.match(a.printed_pdf_endnote_text,/^See /i);
      assert.equal(a.printed_pdf_endnote_text.replace(/\s/g,''),a.structured_endnote_text.replace(/\s/g,''));
      assert.equal(a.structured_source_code,row.structured_comparison_columns[a.column].source_code);
      assert.equal(a.structured_row_index,row.structured_comparison_columns[a.column].row_index);
      assert.ok(a.pdf_note_page>0);
    }
  }
  assert.deepEqual(artifact.benchmark.dated_source_checks.map(x=>x.endnote_matches),[71,71,71,0,0]);
  assert.ok(artifact.benchmark.dated_source_checks.every(x=>x.unresolved_differences.length===0));
  assert.equal(artifact.benchmark.current_source_column_comparisons,282);
  assert.equal(artifact.benchmark.mismatches,0);
});
