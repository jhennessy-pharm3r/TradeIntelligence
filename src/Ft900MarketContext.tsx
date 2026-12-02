import {useState} from 'react';
import type {Route} from './model';
import {ft900ContextScope} from './ft900-context-scope';
import {tradeFt900Comparison,type Ft900ComparisonMode} from './trade-analytics';
import {TradeVintageComparison} from './TradeVintageComparison';
import issues from '../lanes/k-i-ft900-2026-vintage-cohort/runtime.json' with {type:'json'};
import q4Issues from './ft900-q4-2025.runtime.json' with {type:'json'};
import janSep2025Issues from './ft900-jan-sep-2025.runtime.json' with {type:'json'};
import './ft900-market-context.css';

const digitGroups=new Intl.NumberFormat('en-US');
const monthLabel=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const monthOnly=new Intl.DateTimeFormat('en-US',{month:'long',timeZone:'UTC'});
const dateLabel=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const date=(value:string)=>new Date(value+'T00:00:00Z');
const printedValue=(value:number,isChange:boolean)=>
  (isChange&&value>0?'+':value<0?'−':'')+digitGroups.format(Math.abs(value));
type Period={printedLabel:string;value:number;period?:string;revisedMarkerPrinted?:boolean};
type Issue=(typeof issues)[number]|(typeof q4Issues)[number]|(typeof janSep2025Issues)[number];
const september=issues[issues.length-1];
const earlierIssues=[...issues.slice(0,-1).reverse(),...q4Issues.slice().reverse(),...janSep2025Issues.slice().reverse()];
const defaultEarlier=earlierIssues[0];
const allIssues=[...earlierIssues,september];
const issueLabel=(row:Issue)=>monthLabel.format(date(row.statisticalMonth+'-01'));

function Ft900Issue({row}:{row:Issue}){
  const label=issueLabel(row);
  const id='ft900-issue-'+row.statisticalMonth;
  const periods:readonly Period[]=row.periods;
  const revised=periods.find(p=>p.revisedMarkerPrinted&&p.period);
  const revisedYearToDate=periods.filter(p=>p.revisedMarkerPrinted&&p.printedLabel.startsWith('Year-to-Date'));
  const isAnnual='periodGrain' in row&&row.periodGrain==='annual';
  const annualNoticePage='annualRevisionNoticePdfPage' in row?row.annualRevisionNoticePdfPage:undefined;
  const priorOriginal=annualNoticePage?janSep2025Issues.find(issue=>issue.statisticalMonth===periods[1].period):undefined;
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
      {revisedYearToDate.length>0&&<>The prior-year year-to-date column also prints “(R)”. </>}
      {!revised?.period&&<>No prior-month “(R)” appears in this table; that does not establish that the value is unchanged from the previous issue. </>}
      {isAnnual?<>Annual means January through December in each year.</>:
        <>Year-to-date means January through {monthOnly.format(date(row.statisticalMonth+'-01'))} in each year.</>} Both changes are shown as published, not calculated from the displayed rounded values.</p>
    {annualNoticePage&&priorOriginal&&<p>This issue includes the publisher’s annual revision notice. The unmarked {issueLabel(priorOriginal)} comparator is {printedValue(row.periods[1].value,false)} here; the separate original {issueLabel(priorOriginal)} issue printed {printedValue(priorOriginal.periods[0].value,false)}.</p>}
    <p><strong>Basis:</strong> {row.accountingBasis}. {row.valuationBasis}.</p>
    <details>
      <summary>Source and optional audit links</summary>
      <p>{row.publishers.join(' and ')} · {row.releaseIds.join(' / ')}. Two formats from the same release, not two observations.</p>
      <ul>
        {annualNoticePage&&<li>Annual revision notice, PDF page {annualNoticePage}. <a href={row.pdf.url+'#page='+annualNoticePage} target="_blank" rel="noreferrer">Open original revision notice (new tab)</a></li>}
        <li>Exhibit {row.pdf.exhibit}, Part {row.pdf.part}, “{row.pdf.section},” PDF page {row.pdf.pdfPage}{'printedPage' in row.pdf&&<> (printed {row.pdf.printedPage})</>}. <a href={row.pdf.url+'#page='+row.pdf.pdfPage} target="_blank" rel="noreferrer">Open original PDF (new tab)</a><br/><small>PDF SHA-256: <code>{row.pdf.sha256}</code></small></li>
        {'member' in row.xlsx?
          <li>{row.xlsx.member}, sheet {row.xlsx.sheet}, {row.xlsx.cells}. <a href={row.xlsx.url} target="_blank" rel="noreferrer">Open original workbook ZIP (new tab)</a><br/><small>ZIP SHA-256: <code>{row.xlsx.sha256}</code><br/>Member SHA-256: <code>{row.xlsx.memberSha256}</code></small></li>:
          <li>Direct XLSX, sheet {row.xlsx.sheet}, {row.xlsx.cells}. <a href={row.xlsx.url} target="_blank" rel="noreferrer">Open original XLSX (new tab)</a><br/><small>XLSX SHA-256: <code>{row.xlsx.sha256}</code></small></li>}
      </ul>
    </details>
  </article>;
}

export function Ft900MarketContext({route}:{route:Route}){
  const [earlierMonth,setEarlierMonth]=useState(defaultEarlier.statisticalMonth);
  const [comparisonMode,setComparisonMode]=useState<Ft900ComparisonMode>('first-prints');
  const earlier=earlierIssues.find(issue=>issue.statisticalMonth===earlierMonth)??defaultEarlier;
  const scope=ft900ContextScope(route);
  const comparison=scope==='visible'?tradeFt900Comparison(allIssues,september.statisticalMonth,earlier.statisticalMonth,comparisonMode):undefined;
  const referenceIssue=comparisonMode==='first-prints'?september:allIssues.find(row=>row.statisticalMonth===comparison?.prints[1].issueMonth);
  if(scope==='other-page')return null;
  const hiddenReason=scope==='finding-selected'?'Close the selected finding.':
    scope==='search-active'?'Clear the published evidence search.':
    scope==='other-jurisdiction'?'Choose All in this release or United States in Evidence jurisdiction.':'';
  return <section className="ledger ft900-market-context" aria-labelledby="ft900-market-context">
    <p className="kicker">SEPARATE HISTORICAL MARKET CONTEXT</p>
    <h2 id="ft900-market-context">U.S. national import context</h2>
    {hiddenReason?<p role="status">National figures are hidden in this view. {hiddenReason} These figures do not describe the selected company evidence.</p>:<>
      <p><strong>{september.item}</strong> is a broad end-use goods category. Twenty-one fixed FT900 issues from January 2025 through September 2026 are available as published. The default compares September 2026 with August’s original value. You can also compare the same statistical month across successive issues. These vintages are not a continuous revised series.</p>
      <p>These national figures do not show Stago or any other company’s imports, individual shipments, countries of origin or destination markets, products or SKUs, tariff classifications or duty rates. All in this release and United States show the same national figures; the evidence jurisdiction filter does not select an origin or destination.</p>
      <label>Earlier published issue <select value={earlierMonth} onChange={event=>setEarlierMonth(event.target.value)}>
        {earlierIssues.map(issue=><option key={issue.statisticalMonth} value={issue.statisticalMonth}>{issueLabel(issue)}</option>)}
      </select></label>
      <TradeVintageComparison view={comparison} mode={comparisonMode} setMode={setComparisonMode}/>
      {referenceIssue&&<Ft900Issue key={referenceIssue.statisticalMonth} row={referenceIssue}/>}
      <Ft900Issue key={earlier.statisticalMonth} row={earlier}/>
    </>}
  </section>;
}
