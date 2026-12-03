import test from 'node:test';
import assert from 'node:assert/strict';
import {history,parseHistory,historyHref,selectHistory,summarizeHistory,historyCsv} from '../src/stago-history/model.ts';
test('historical archive aggregation keeps candidates, repeated payload and exact FEI separate',()=>{
 const f=parseHistory('#/trade');const s=summarizeHistory(selectHistory(f));
 assert.equal(s.total,13239);assert.equal(s.by.fei.size,10);assert.equal(s.by.origin.size,9);assert.equal(s.by.code.size,65);
 assert.equal(history.audit.candidates,2257);assert.equal(history.audit.distinctPayloadRows,15461);assert.equal(history.months.length,128);
 const next={...f,year:'2024',origin:'FR'};assert.deepEqual(parseHistory(historyHref('#/trade?country=US',next)),next);
 const rows=selectHistory(next);assert.ok(rows.length>0&&rows.every(r=>r[0].startsWith('2024')&&r[2]==='FR'));
 assert.match(historyCsv(rows),/reviewed-upstream/);assert.ok(!history.rows.some(r=>r[0]==='2021-07'||r[0]==='2025-03'));
});
