import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {enforcementReportsForRecall} from '../src/fda-enforcement-evidence.ts';

const read=path=>JSON.parse(readFileSync(new URL('../lanes/'+path,import.meta.url)));
const proof=read('c-g-fda-enforcement/enforcement-report-receipt.json').projection;
const reports=read('c-g-fda-enforcement/enforcement-runtime.json');
const recall=read('c-g-fda-recall/recall-runtime.json').records;

test('runtime enforcement reports are only the minimum checked FDA projection, attached to exact existing product keys',()=>{
  const source=new Map(proof.source_queries.map(q=>[q.recall_number,q]));
  assert.deepEqual(reports,proof.records.map(row=>({
    recallNumber:row.recall_number,eventId:row.event_id,recallingFirm:row.recalling_firm_as_reported,
    initiated:row.recall_initiation_date,cdrhId:row.companion_cdrh_record_id,cdrhPosted:row.companion_fda_posted,
    centerDate:row.center_classification_date_as_reported,issued:row.enforcement_report_issued,
    vintage:source.get(row.recall_number).last_updated,sha256:source.get(row.recall_number).sha256
  })));
  const result=enforcementReportsForRecall(recall);
  assert.equal(result.size,7);
  assert.deepEqual(new Set(result.keys()),new Set(recall.map(r=>r.recallNumber)));
  assert.equal(new Set([...result.values()].map(r=>r.eventId)).size,4);
  for (const [key,report] of result) {
    assert.equal(report.officialUrl,source.get(key).url);
    assert.equal(report.locator,'results[0] (zero-based)');
    assert.equal(report.cdrhId,recall.find(r=>r.recallNumber===key).cfresId);
    for (const excluded of ['fei','firm_fei_number','classification','status','reason_for_recall']) {
      assert(!Object.hasOwn(report,excluded));
    }
  }
  const example=result.get('Z-2473-2025');
  assert.deepEqual([example.initiated,example.cdrhPosted,example.centerDate,example.issued],
    ['2025-07-21','2025-08-28','2025-08-29','2025-09-03']);
});

test('no new, missing, swapped, duplicate or mismatched report can attach to an existing recall',()=>{
  const first=reports[0], rest=reports.slice(1);
  const mutated=fields=>[{...first,...fields},...rest];
  const changes=[rest,[...reports,first],[rest[0],...rest],
    mutated({recallNumber:'Z-9999-2026'}),mutated({recallingFirm:'Other'}),mutated({eventId:'00000'}),
    mutated({initiated:'2025-09-13'}),mutated({cdrhId:'217753'}),mutated({cdrhPosted:'2025-10-17'}),
    mutated({centerDate:'2025-02-31'}),mutated({issued:'2025-10-01'}),mutated({sha256:'0'}),
    mutated({fei:'2245451'}),mutated({status:'unsupported'}),mutated({officialUrl:'https://example.test/'})];
  for (const bad of changes) assert.equal(enforcementReportsForRecall(recall,bad),undefined);
  assert.equal(enforcementReportsForRecall(recall.slice(1),reports),undefined);
  assert.equal(enforcementReportsForRecall(recall.map(r=>({...r,posted:'2025-12-01'})),reports),undefined);
});
