import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const receipt=JSON.parse(readFileSync(new URL('../lanes/b-h-pakistan-cuin/receipt.json',import.meta.url)));

test('bounded two-source CUIN comparison leaves dated legal identity and ownership unresolved',()=>{
  const {registry_archive:registry,company_self_report:company,format_reference:format,bounded_link:link,
    registry_nonmatches:neighbours,historical_context:history}=receipt.projection;
  assert.equal(registry.cuin_as_shown.padStart(format.cuin_boxes,'0'),company.cuin_as_shown);
  assert.equal(link.comparison_key,'0063262');
  assert.equal(registry.page,38);
  assert.equal(registry.auditor_appointment_date_as_shown,'2019-04-30');
  assert.equal(company.incorporation_date_as_self_reported,'2007-10-29');
  assert.ok(neighbours.every(row=>row.cuin_as_shown.padStart(7,'0')!==link.comparison_key));
  assert.deepEqual(neighbours.map(x=>x.cuin_as_shown),['437','3558']);
  assert.equal(history.competition_report.report_year,2017);
  assert.equal(history.competition_report.transaction_date_established,false);
  assert.equal(history.competition_report.cuin_link_established,false);
  assert.notEqual(history.competition_report.entries[0].named_target,history.competition_report.entries[1].named_target);
  assert.equal(history.group_timeline.year_as_reported,2021);
  assert.equal(history.group_timeline.legal_rename_documented,false);
  assert.equal(link.entity_link_to_drap_role_resolved,false);
  assert.equal(link.legal_rename_effective_date,null);
  assert.equal(link.dated_ownership_resolved,false);
  assert.equal(link.present_status_resolved,false);
  assert.equal(link.verified_external_partners_added,0);
  assert.deepEqual(Object.keys(receipt.sources),['auditors.pdf','company-about.html','secp-form.pdf','ccp-report.pdf','group-about.html']);
  for (const [name,source] of Object.entries(receipt.sources)) {
    assert.equal(source.original_captures.length,name.endsWith('.html')?2:1);
    for (const p of source.original_captures) {
      assert.ok(p.bytes>0);
      assert.match(p.sha256,/^[a-f0-9]{64}$/);
    }
    assert.equal('content_pin_excluding_single_xid' in source,name.endsWith('.html'));
  }
});
