import {useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import later from '../lanes/g-de-legacy-refusals/runtime.json';
import earlier from '../lanes/g-de-legacy-refusals-2014-18/runtime.json';
import {deRefusalReportScope,type DeRefusalPeriod} from './de-refusal-report-nav';
import './de-refusal-report.css';

const subscribe=(onChange:()=>void)=>{
  window.addEventListener('hashchange',onChange);
  return ()=>window.removeEventListener('hashchange',onChange);
};
const address=()=>location.hash;
const number=new Intl.NumberFormat('en-US');
const date=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
const month=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
const monthText=(value:string)=>month.format(new Date(value+'-01T00:00:00Z'));

export function GermanyRefusalReport(){
  const scope=deRefusalReportScope(useSyncExternalStore(subscribe,address));
  const view=scope.view;
  const period=view==='open'?scope.period:undefined;
  const model=period==='2014-2018'?earlier:later;
  const backHref=view==='hidden'?'':scope.backHref;
  const before=useRef<{view:typeof view;backHref:string;period?:DeRefusalPeriod}|undefined>(undefined);
  const opener=useRef<HTMLAnchorElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useLayoutEffect(()=>{
    const prior=before.current;
    before.current={view,backHref,period};
    if(view==='open'&&(prior?.view!=='open'||prior.period!==period))heading.current?.focus({preventScroll:true});
    else if(view==='entry'&&prior?.view==='open'&&prior.backHref===backHref)
      opener.current?.focus({preventScroll:true});
  },[view,backHref,period]);

  if(view==='hidden')return null;
  return <section className="ledger de-refusal-report" aria-labelledby="de-refusal-report">
    <p className="kicker">SEPARATE FDA LEGACY REPORT</p>
    <h2 id="de-refusal-report" ref={heading} tabIndex={-1} aria-describedby={view==='open'?'de-report-period-selected':undefined}>Germany-selected FDA refusal report</h2>
    <p>Germany is the reported manufacturer country selected in the FDA report. The evidence jurisdiction is United States. Your evidence search and jurisdiction filters do not recalculate this fixed report check.</p>
    {view==='entry'?<>
      <p>Compare two separate checked periods: 2014–2018 and 2019–2023.</p>
      <a ref={opener} href={scope.openHref}>Open Germany refusal report evidence</a>
    </>:
      view==='unavailable'?<>
        <p role="status">No checked refusal report matches this link. No figures are shown.</p>
        <a href={scope.backHref}>Back to Trade evidence</a>
      </>:<>
        <a href={scope.backHref}>Back to Trade evidence</a>
        <p id="de-report-period-selected"><strong>Selected report period: {period==='2014-2018'?'2014–2018':'2019–2023'}.</strong> The two periods are shown separately, not added together.</p>
        <nav className="de-report-periods" aria-label="Germany report period">
          <a href={scope.earlierHref} aria-current={period==='2014-2018'?'page':undefined}>2014–2018</a>
          <a href={scope.openHref} aria-current={period==='2019-2023'?'page':undefined}>2019–2023</a>
        </nav>
        <dl>
          <dt>Calendar months reconciled</dt><dd>{model.months} of {model.attempted}</dd>
          <dt>Report refusal lines screened</dt><dd>{number.format(model.lines)}</dd>
          <dt>Exact reported manufacturer FEI and name screened</dt><dd>{model.target.fei} · {model.target.name}</dd>
          <dt>Exact match in the checked lines</dt><dd>{model.exactMatches===0?'No exact match':number.format(model.exactMatches)}</dd>
          <dt>Report captured</dt><dd><time dateTime={model.captureDate}>{date.format(new Date(model.captureDate+'T00:00:00Z'))}</time></dd>
        </dl>
        <p>This result applies only to the Germany-selected legacy report, {monthText(model.firstMonth)} through {monthText(model.lastMonth)}, and the exact FEI/name above. It does not prove zero company-wide refusals. These are refusal lines, not shipments or a denominator for a refusal rate. They do not identify routes, customs roles or an importer of record.</p>
        <table>
          <caption>Germany-selected FDA report coverage by calendar year</caption>
          <thead><tr><th scope="col">Year</th><th scope="col">Months checked</th><th scope="col">Refusal lines</th></tr></thead>
          <tbody>{model.years.map(row=><tr key={row.year}>
            <th scope="row">{row.year}</th><td>{row.months}</td><td>{number.format(row.lines)}</td>
          </tr>)}</tbody>
        </table>
        <p><strong>National ZIP was unavailable when this check ran.</strong> FDA’s listed {model.missingArchive.file} returned HTTP {model.missingArchive.status} with HTML. This legacy report is not the national archive. The Trade coverage page links the original national ZIPs recovered later.</p>
        <p><strong>Separate original-file control: {monthText(model.control.month)}.</strong> All {model.control.lines} Germany-selected lines matched the reviewed FDA ZIP on exact line key and displayed FEI/name. This checks the method for one month outside the interval; it does not itself verify the separately recovered national ZIP.</p>
        <details key={period}>
          <summary>Source fingerprints and optional FDA audit links</summary>
          <dl>
            <dt>Publisher and selection</dt><dd>U.S. Food and Drug Administration · Import Refusal Report · Germany (DE)</dd>
            <dt>Legacy report selector page SHA-256</dt><dd><code>{model.report.sha256}</code></dd>
            <dt>404 HTML response, not ZIP bytes</dt><dd>{number.format(model.missingArchive.responseBytes)} bytes · SHA-256 <code>{model.missingArchive.responseSha256}</code></dd>
            <dt>Control ZIP member and CRC32</dt><dd>{model.control.member} · <code>{model.control.memberCrc32}</code></dd>
            <dt>Reviewed control ZIP SHA-256</dt><dd><code>{model.control.zipSha256}</code></dd>
          </dl>
          <ul>
            <li><a href={model.report.url} target="_blank" rel="noreferrer">Open FDA public report selector (new tab)</a></li>
            <li><a href={model.control.zipUrl} target="_blank" rel="noreferrer">Open official FDA control archive URL (new tab)</a> ({period==='2019-2023'?'rolling archive; verify the reviewed fingerprint':'historical archive; verify the reviewed fingerprint'})</li>
          </ul>
        </details>
      </>}
  </section>;
}
