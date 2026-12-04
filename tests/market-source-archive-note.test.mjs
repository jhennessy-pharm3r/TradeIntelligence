import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {marketSourceArchiveNote} from '../src/market/market-source-archive-note.ts';

const bytes=readFileSync(new URL('../lanes/c03-market-archive-denominator/receipt.json',import.meta.url));
const receipt=JSON.parse(bytes);
const sha=receipt.input_sha256['market-index.json'];
const historySha=receipt.input_sha256.historicalProjection;
const totals=receipt.totals;
const index={
 upstream:receipt.upstream_commit,tier:'reviewed-upstream',
 totals:{sourceRows:totals.shared_upstream_all_industry_rows_reported_scanned,selectedRows:totals.market_weighted_occurrences},
 periods:receipt.archive_months.map(m=>({period:m.archive_month,sourceRows:m.shared_upstream_all_industry_rows_reported_scanned,selectedRows:m.market_weighted_occurrences,weeklySources:new Array(m.matched_reported_members).fill(null)})),
};

test('only the audited display fields and exact verified Market index can enable the source note',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'4006cfa905de3450f41710c99176dd8c137db2ad9ff30e91fcfeb3a999acc6d6');
 assert.equal(receipt.independent_original_archives_replayed,false);
 assert.equal(totals.historical_selected_manufacturer_occurrences_in_market_prefix_scope,0);
 assert.equal(totals.market_weighted_occurrences_at_selected_manufacturer_feis,0);
 assert.deepEqual(marketSourceArchiveNote(index,sha,historySha),{
  indexSha256:sha,historicalProjectionSha256:historySha,
  receiptUrl:'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/502c9bc0f59e7e74a50323e8d60eb4de018fcb16/lanes/c03-market-archive-denominator/receipt.json',
  upstream:receipt.upstream_commit,tier:'reviewed-upstream',
  archivePeriodKey:receipt.archive_months.map(m=>m.archive_month).join(','),
  members:totals.matched_reported_members,
  sourceRows:totals.shared_upstream_all_industry_rows_reported_scanned,
  marketOccurrences:totals.market_weighted_occurrences,
  stagoManufacturerOccurrences:totals.historical_selected_manufacturer_weighted_occurrences,
 });
});

test('either audit pin on its own is insufficient, and an incomplete index suppresses only the note',()=>{
 assert.equal(marketSourceArchiveNote(index,sha,'f'.repeat(64)),undefined);
 assert.equal(marketSourceArchiveNote(index,'f'.repeat(64),historySha),undefined);
 assert.equal(marketSourceArchiveNote(index,null,historySha),undefined);
 for(const shifted of [
  {...index,upstream:'latest'}, {...index,tier:'original-replay'},
  {...index,totals:{...index.totals,sourceRows:index.totals.sourceRows*2}},
  {...index,totals:{...index.totals,selectedRows:index.totals.selectedRows+153}},
  {...index,periods:index.periods.slice(1)},
  {...index,periods:[...index.periods.slice(0,2),{...index.periods[2],weeklySources:[]}]},
  {...index,periods:[...index.periods.slice(0,2),{...index.periods[2],selectedRows:1}]},
 ])assert.equal(marketSourceArchiveNote(shifted,sha,historySha),undefined);
});
