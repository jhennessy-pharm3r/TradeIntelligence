import type {Route} from './model';
import {ft900ContextScope} from './ft900-context-scope';
import august from '../lanes/k-i-ft900-medical-equipment/runtime.json';
import september from './ft900-sept-2026.runtime.json';
import './ft900-market-context.css';

const digitGroups=new Intl.NumberFormat('en-US');
const monthLabel=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const monthOnly=new Intl.DateTimeFormat('en-US',{month:'long',timeZone:'UTC'});
const dateLabel=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const date=(value:string)=>new Date(value+'T00:00:00Z');
const printedValue=(value:number,isChange:boolean)=>
  (isChange&&value>0?'+':value<0?'−':'')+digitGroups.format(Math.abs(value));
type Issue=typeof august;

function Ft900Issue({row}:{row:Issue}){
  const label=monthLabel.format(date(row.statisticalMonth+'-01'));
  const id='ft900-issue-'+row.statisticalMonth;
  const revised=row.periods.find(p=>p.revisedMarkerPrinted&&p.period);
  return <article className="catalogue-reader" aria-labelledby={id}>
    <h3 id={id}>{label} FT900 issue</h3>
    <p>Published <time dateTime={row.releaseDate}>{dateLabel.format(date(row.releaseDate))}</time>. This is one fixed historical release, not a current estimate.</p>
    <table>
      <caption>As published · {row.unit} · {row.seasonallyAdjusted?'seasonally adjusted':''}</caption>
      <thead><tr><th scope="col">Period or comparison</th><th scope="col">Value</th></tr></thead>
      <tbody>{row.periods.map(p=><tr key={p.printedLabel}>
        <th scope="row">{p.printedLabel}</th><td>{printedValue(p.value,p.printedLabel.endsWith('Change'))}</td>
      </tr>)}</tbody>
    </table>
    <p>{revised?.period&&<>“(R)” marks the {monthOnly.format(date(revised.period+'-01'))} column revised in this release. </>}
      Year-to-date means January through {monthOnly.format(date(row.statisticalMonth+'-01'))} in each year. Both changes are shown as published, not calculated from the displayed rounded values.</p>
    <p><strong>Basis:</strong> {row.accountingBasis}. {row.valuationBasis}.</p>
    <details>
      <summary>Source and optional audit links</summary>
      <p>{row.publishers.join(' and ')} · {row.releaseIds.join(' / ')}. Two formats from the same release, not two observations.</p>
      <ul>
        <li>Exhibit {row.pdf.exhibit}, Part {row.pdf.part}, “{row.pdf.section},” PDF page {row.pdf.pdfPage} (printed {row.pdf.printedPage}). <a href={row.pdf.url+'#page='+row.pdf.pdfPage} target="_blank" rel="noreferrer">Open original PDF (new tab)</a><br/><small>PDF SHA-256: <code>{row.pdf.sha256}</code></small></li>
        <li>{row.xlsx.member}, sheet {row.xlsx.sheet}, {row.xlsx.cells}. <a href={row.xlsx.url} target="_blank" rel="noreferrer">Open original workbook ZIP (new tab)</a><br/><small>ZIP SHA-256: <code>{row.xlsx.sha256}</code><br/>Member SHA-256: <code>{row.xlsx.memberSha256}</code></small></li>
      </ul>
    </details>
  </article>;
}

export function Ft900MarketContext({route}:{route:Route}){
  const scope=ft900ContextScope(route);
  if(scope==='other-page')return null;
  const hiddenReason=scope==='finding-selected'?'Close the selected finding.':
    scope==='search-active'?'Clear the published evidence search.':
    scope==='other-jurisdiction'?'Choose All in this release or United States in Evidence jurisdiction.':'';
  return <section className="ledger ft900-market-context" aria-labelledby="ft900-market-context">
    <p className="kicker">SEPARATE HISTORICAL MARKET CONTEXT</p>
    <h2 id="ft900-market-context">U.S. national import context</h2>
    {hiddenReason?<p role="status">National figures are hidden in this view. {hiddenReason} These figures do not describe the selected company evidence.</p>:<>
      <p><strong>{august.item}</strong> is a broad end-use goods category. These two historical FT900 issues are shown as published. The September issue revises August; the original August issue remains available below.</p>
      <p>These national figures do not show Stago or any other company’s imports, individual shipments, countries of origin or destination markets, products or SKUs, tariff classifications or duty rates. All in this release and United States show the same national figures; the evidence jurisdiction filter does not select an origin or destination.</p>
      <Ft900Issue row={september}/>
      <Ft900Issue row={august}/>
    </>}
  </section>;
}
