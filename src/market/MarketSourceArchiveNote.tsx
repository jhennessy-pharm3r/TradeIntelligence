import type {MarketIndex} from './market-model';
import {marketSourceArchiveNote} from './market-source-archive-note';

const nf=new Intl.NumberFormat('en-US');

export function MarketSourceArchiveNote({index,verifiedSha256,historicalProjectionSha256}:{
  index:MarketIndex;verifiedSha256:string|null;historicalProjectionSha256:string;
}){
  const note=marketSourceArchiveNote(index,verifiedSha256,historicalProjectionSha256);
  if(!note)return null;
  return <section aria-labelledby="market-shared-archive-scan">
    <h3 id="market-shared-archive-scan">Two selections, one reported archive scan</h3>
    <p>The pinned August–October 2026 comparison matches the same {nf.format(note.members)} reviewed-upstream archive members. Upstream reports scanning {nf.format(note.sourceRows)} rows across all industries. Count that scan once.</p>
    <p>In that comparison, Market selected {nf.format(note.marketOccurrences)} FDA product-line occurrences. The audited Stago snapshot counted {nf.format(note.stagoManufacturerOccurrences)} occurrences at selected manufacturer IDs as filed, outside that Market selection. These are fixed audit counts, not live Company totals. Do not add the two selections.</p>
    <p>The original FDA archives were not independently replayed. This comparison is not a line-level match, evidence of company absence, or a shipment count. <a href={note.receiptUrl} target="_blank" rel="noreferrer">Read the pinned comparison receipt (new tab)</a>.</p>
  </section>;
}
