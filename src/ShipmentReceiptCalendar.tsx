import {useRef,useState} from 'react';
import {shipmentArchiveCurrent as receipt} from './shipment-archive-current';
import {publisherArchiveInventory as publisher} from './fda-publisher-archive-inventory';
import {originalReplay} from './trade-lines/original-replay';
import {tradeArchiveRows,tradeArchiveYear,type ShipmentReceiptCell} from './trade-analytics';
import './shipment-receipt-calendar.css';
import './trade-analytical-visuals.css';

const years=[...new Set(receipt.months.map(row=>row.month.slice(0,4)))];
const monthName=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const shortMonth=new Intl.DateTimeFormat('en-US',{month:'short',timeZone:'UTC'});
const outcomes:Record<ShipmentReceiptCell['status'],string>={
  upstream_zip_and_members:'Upstream ZIP and member receipts',
  upstream_members_only:'Upstream member receipts only',
  unknown:'Unknown (no verified upstream receipt)',
  'not-listed':'Outside the pinned inventory',
};
const compact:Record<ShipmentReceiptCell['status'],string>={
  upstream_zip_and_members:'ZIP + members',upstream_members_only:'Members only',unknown:'Unknown','not-listed':'Not listed',
};
const date=(month:string)=>new Date(month+'-01T00:00:00Z');
const label=(month:string)=>monthName.format(date(month));
const {upstream,counts,historical,overlappingPayloadMonths,archiveScopedCounts}=receipt;
const format=(n:number)=>n.toLocaleString('en-US');
const audited=(source:typeof upstream)=>source.repo+'/blob/'+source.commit+'/'+source.path;

export function ShipmentReceiptCalendar(){
  const [year,setYear]=useState(years[years.length-1]);
  const [month,setMonth]=useState('');
  const selectedTile=useRef<HTMLButtonElement>(null);
  const cohort=tradeArchiveYear(receipt.months,year);
  const rows=cohort?tradeArchiveRows(cohort,month):[];
  return <details className="shipment-receipt-calendar">
    <summary>FDA Shipment Details archive receipt calendar</summary>
    <p><strong>Current ImportDemo snapshot:</strong> {counts.upstreamWholeZipMonths} of {counts.listedMonths} listed archive months have upstream-reported whole ZIP hashes and member receipts. {counts.unknownMonths} listed months remain unknown, not zero: {receipt.unknownMonths.map(label).join(' and ')}. This pinned snapshot reported no independent replay or admissions. The separate TradeIntelligence direct-source check below does not change those snapshot counts.</p>
    <div className="notice" data-testid="fda-publisher-inventory-detail"><p><strong>Latest FDA publisher availability ({publisher.reviewedOn}):</strong> {publisher.listedCount} months listed; {publisher.pinnedWholeZipCount} with pinned upstream whole ZIP receipts. Missing pinned receipts: {publisher.noPinnedWholeZipReceipt.map(label).join(', ')}. {publisher.newlyListed.map(label).join(', ')} is newly listed, not a newly verified archive.</p><p><a href={publisher.sourceUrl} target="_blank" rel="noreferrer">Open FDA publisher availability inventory (new tab)</a> · <a href={publisher.acquisitionRun} target="_blank" rel="noreferrer">Review publisher inventory acquisition (new tab)</a>. Inventory check passed; other checks in the acquisition run failed.</p></div>
    <div className="notice" data-testid="fda-original-replay-witness"><p><strong>Direct original-source check:</strong> {originalReplay.monthCount} of {publisher.listedCount} currently listed months; {format(originalReplay.selectedCount)} selected field locators checked. {originalReplay.canonicalAdmissions} canonical admissions. Remaining original replay, independent selection recall and reuse review are outstanding.</p>{originalReplay.archives.map(a=><p key={a.month}>{label(a.month)}: {format(a.rowsScanned)} original CSV rows scanned across {a.membersChecked} members; {format(a.feiSelected)} FEI-selected and {format(a.nameReview)} name-review locators. <a href={a.acquisitionRun} target="_blank" rel="noreferrer">Review direct replay receipt (new tab)</a>. {a.currentRuleChecked?'Current pinned manufacturer-only rule audit reconciled; historical rule version and entity recall unverified.':'Current-rule audit not established for this month.'}</p>)}</div>
    <p><strong>Repeated member payload:</strong> {counts.upstreamMemberReceipts} member receipts represent {counts.distinctUpstreamMemberPayloads} distinct reported payload digests. October and November 2024 report the same member payload under different names; archive totals are not unique line totals.</p>
    <p>These are archive filename months, not refusal, entry or shipment dates. Coverage does not change with company or country filters and does not establish shipments, sites, parties or routes. Refusal archives and national market figures are separate.</p>
    <label>Archive year <select value={year} onChange={event=>{setYear(event.target.value);setMonth('');}}>
      {years.map(y=><option key={y} value={y}>{y}</option>)}
    </select></label>
    {cohort?<div className="trade-analysis">
      <p><strong>{year} pinned archive inventory</strong> · {cohort.counts.listed} listed calendar months. Select a listed month to see its receipt row.</p>
      <ul role="list" className="trade-year-breakdown" aria-label={year+' archive receipt status counts'}>
        <li>{cohort.counts.wholeZip} ZIP + members</li><li>{cohort.counts.membersOnly} members only</li>
        <li>{cohort.counts.unknown} unknown</li><li>{cohort.counts.notListed} not listed</li>
      </ul>
      <ul role="list" className="trade-coverage-grid" aria-label={year+' archive status heatmap'}>
        {cohort.tiles.map(tile=><li key={tile.month}>{tile.status==='not-listed'?
          <span className="trade-coverage-tile" data-status={tile.status}>
            <strong>{shortMonth.format(date(tile.month))}</strong><small>{compact[tile.status]}</small></span>:
          <button type="button" className="trade-coverage-tile" data-status={tile.status}
            aria-label={label(tile.month)+': '+outcomes[tile.status]+(overlappingPayloadMonths.includes(tile.month)?'; repeated member payload reported':'')} aria-pressed={tile.month===month}
            ref={tile.month===month?selectedTile:undefined}
            onClick={()=>setMonth(tile.month)}>
            <strong>{shortMonth.format(date(tile.month))}</strong><small>{compact[tile.status]}</small>
            {overlappingPayloadMonths.includes(tile.month)&&<small>Repeated payload</small>}</button>}</li>)}
      </ul>
      {month&&<div className="trade-month-view"><span role="status">Showing the {label(month)} receipt status below.</span>
        <button type="button" onClick={()=>{selectedTile.current?.focus();setMonth('');}}>Show all {year} listed months</button></div>}
      <table>
        <caption>{month?label(month)+' archive receipt status':year+' archive months in the pinned inventory'}</caption>
        <thead><tr><th scope="col">Archive month</th><th scope="col">Receipt status</th></tr></thead>
        <tbody>{rows.map(row=><tr key={row.month}><th scope="row">{label(row.month)}</th><td>
          {outcomes[row.status]}{row.memberReceipts!==null&&<> · {row.memberReceipts} member receipts</>}
          {overlappingPayloadMonths.includes(row.month)&&<> · Repeated member payload across October and November 2024</>}
        </td></tr>)}</tbody>
      </table>
    </div>:<p role="status">No verified archive calendar can be shown for this year.</p>}
    <p>The pinned ImportDemo inventory ends in October 2026. November 2026 is in the newer FDA publisher inventory but has no pinned receipt; December 2026 is outside both checked inventories. Neither establishes known-empty activity.</p>
    <p>ImportDemo receipt dated <time dateTime={upstream.reportedAsOf}>{upstream.reportedAsOf}</time>. Commit <code>{upstream.commit}</code>. Receipt SHA-256 <code>{upstream.sha256}</code>.</p>
    <p><a href={audited(upstream)} target="_blank" rel="noreferrer">Open current pinned ImportDemo receipt (new tab)</a></p>
    <details>
      <summary>ImportDemo archive-scoped counts</summary>
      <p>ImportDemo reported {format(archiveScopedCounts.scannedRows)} scanned rows, {format(archiveScopedCounts.manufacturerFeiSelectedLines)} manufacturer-FEI-selected lines, and {format(archiveScopedCounts.manufacturerNameReviewLines)} separate manufacturer-name-review lines. These are upstream totals across archives, with a known repeated payload. They do not count unique lines, shipments, companies, importers or product/material matches. Name review does not establish an identity.</p>
    </details>
    <details>
      <summary>Historical ImportDemo receipt snapshot</summary>
      <p>The earlier <time dateTime={historical.upstream.reportedAsOf}>{historical.upstream.reportedAsOf}</time> snapshot had {historical.counts.upstreamReceiptMonths} of {historical.counts.listedMonths} listed archive months with upstream member receipts ({historical.counts.upstreamWholeZipMonths} with whole ZIP hashes; one member-only). {historical.counts.unknownMonths} months were then unknown. October 2026 gained an upstream whole ZIP hash in the current snapshot. Neither snapshot is an independent FDA replay.</p>
      <p><a href={audited(historical.upstream)} target="_blank" rel="noreferrer">Open historical pinned ImportDemo receipt (new tab)</a></p>
    </details>
  </details>;
}
