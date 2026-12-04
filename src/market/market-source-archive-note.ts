// Minimal display projection of the reviewed counts-only #429 receipt. Do not
// bundle member receipts, historical rows or other comparison tiers here.
const reviewedMarketArchive=Object.freeze({
  indexSha256:'5d31c553589d74a400e727d5e73f8a3bb08b5c5d345204d69a39d1c1ee768bd3',
  historicalProjectionSha256:'9e96f42d4d4ec66c815babb5d987b8e1b449a9d82887002a421b4a8ac1427945',
  receiptUrl:'https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/502c9bc0f59e7e74a50323e8d60eb4de018fcb16/lanes/c03-market-archive-denominator/receipt.json',
  upstream:'ea81fd570c6f4cadd8531dc827f17dcda5f76f5b',
  tier:'reviewed-upstream',
  archivePeriodKey:'2026-08,2026-09,2026-10',
  members:13,
  sourceRows:40_039_504,
  marketOccurrences:291_602,
  stagoManufacturerOccurrences:153,
});

type NoteIndex={
  upstream:string;tier:string;totals:{sourceRows:number;selectedRows:number};
  periods:readonly {period:string;sourceRows:number;selectedRows:number;weeklySources:readonly unknown[]}[];
};

// The caller passes the Market build digest after the response passes the
// existing index check; the History digest comes from the compiled projection.
// Drift on either side leaves the existing inventory available without this note.
export function marketSourceArchiveNote(index:NoteIndex,verifiedSha256:string|null,historicalProjectionSha256:string){
  const r=reviewedMarketArchive;
  if(verifiedSha256!==r.indexSha256||historicalProjectionSha256!==r.historicalProjectionSha256||
    index.tier!==r.tier||index.upstream!==r.upstream||
    index.totals.sourceRows!==r.sourceRows||index.totals.selectedRows!==r.marketOccurrences||
    index.periods.map(p=>p.period).join(',')!==r.archivePeriodKey||
    index.periods.reduce((n,p)=>n+p.weeklySources.length,0)!==r.members||
    index.periods.reduce((n,p)=>n+p.sourceRows,0)!==r.sourceRows||
    index.periods.reduce((n,p)=>n+p.selectedRows,0)!==r.marketOccurrences)return;
  return r;
}
