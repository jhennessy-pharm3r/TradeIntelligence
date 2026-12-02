import {useState} from 'react';
import receipt from '../lanes/g-trade-coverage-batch/shipment-receipt-runtime.json';
import './shipment-receipt-calendar.css';

const years=[...new Set(receipt.months.map(row=>row.month.slice(0,4)))];
const monthName=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const outcomes:Record<string,string>={
  upstream_zip_and_members:'Upstream ZIP and member receipts',
  upstream_members_only:'Upstream member receipts only',
  unknown:'Unknown (no verified upstream receipt)',
};
const label=(month:string)=>monthName.format(new Date(month+'-01T00:00:00Z'));
const {upstream,counts}=receipt;

export function ShipmentReceiptCalendar(){
  const [year,setYear]=useState(years[years.length-1]);
  const months=receipt.months.filter(row=>row.month.startsWith(year+'-'));
  return <details className="shipment-receipt-calendar">
    <summary>FDA Shipment Details archive receipt calendar</summary>
    <p><strong>Upstream metadata only.</strong> The pinned ImportDemo audit reported {counts.upstreamReceiptMonths} of {counts.listedMonths} listed archive months with member receipts and {counts.upstreamWholeZipMonths} with a whole ZIP hash. Those months account for {counts.upstreamMemberReceipts} upstream member receipts. {counts.unknownMonths} listed months remain unknown, not zero. This app independently replayed none of those Shipment Details archive months.</p>
    <p>This calendar is for archive filenames, not refusal, entry or shipment dates. There are no company, product, origin, route or shipment counts here. It is separate from the refusal archives and the national market figures.</p>
    <label>Archive year <select value={year} onChange={event=>setYear(event.target.value)}>
      {years.map(y=><option key={y} value={y}>{y}</option>)}
    </select></label>
    <table>
      <caption>{year} archive months in the pinned inventory</caption>
      <thead><tr><th scope="col">Archive month</th><th scope="col">Receipt status</th></tr></thead>
      <tbody>{months.map(row=><tr key={row.month}><th scope="row">{label(row.month)}</th><td>
        {outcomes[row.status]}{row.memberReceipts!==null&&<> · {row.memberReceipts} member receipts</>}
      </td></tr>)}</tbody>
    </table>
    <p>The checked inventory ends in October 2026. Later months are outside this pinned inventory, not known empty.</p>
    <p>ImportDemo receipt dated <time dateTime={upstream.reportedAsOf}>{upstream.reportedAsOf}</time>. Commit <code>{upstream.commit}</code>. Receipt SHA-256 <code>{upstream.sha256}</code>.</p>
    <p><a href={upstream.repo+'/blob/'+upstream.commit+'/'+upstream.path} target="_blank" rel="noreferrer">Open pinned upstream receipt (new tab)</a></p>
  </details>;
}
