import {useLayoutEffect,useRef,useSyncExternalStore} from 'react';
import model from '../lanes/g-de-legacy-refusals/runtime.json';
import {deRefusalReportScope} from './de-refusal-report-nav';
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
  const backHref=view==='hidden'?'':scope.backHref;
  const before=useRef<{view:typeof view;backHref:string}|undefined>(undefined);
  const opener=useRef<HTMLAnchorElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useLayoutEffect(()=>{
    const prior=before.current;
    before.current={view,backHref};
    if(view==='open'&&prior?.view!=='open')heading.current?.focus({preventScroll:true});
    else if(view==='entry'&&prior?.view==='open'&&prior.backHref===backHref)
      opener.current?.focus({preventScroll:true});
  },[view,backHref]);

  if(view==='hidden')return null;
  return <section className="ledger de-refusal-report" aria-labelledby="de-refusal-report">
    <p className="kicker">SEPARATE FDA LEGACY REPORT</p>
    <h2 id="de-refusal-report" ref={heading} tabIndex={-1}>Germany-selected FDA refusal report</h2>
    <p>Germany is the reported manufacturer country selected in the FDA report. The evidence jurisdiction is United States. Your evidence search and jurisdiction filters do not recalculate this fixed report check.</p>
    {view==='entry'?<a ref={opener} href={scope.openHref}>Open Germany refusal report evidence</a>:
      view==='unavailable'?<>
        <p role="status">No checked refusal report matches this link. No figures are shown.</p>
        <a href={scope.backHref}>Back to Trade evidence</a>
      </>:<>
        <a href={scope.backHref}>Back to Trade evidence</a>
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
        <p><strong>National ZIP still unavailable in this check.</strong> FDA’s listed {model.missingArchive.file} returned HTTP {model.missingArchive.status} with HTML. This legacy report is not the national archive.</p>
        <p><strong>Separate original-file control: {monthText(model.control.month)}.</strong> All {model.control.lines} Germany-selected lines matched the reviewed FDA ZIP on exact line key and displayed FEI/name. This checks the method for one month outside the interval; it does not verify the missing national ZIP.</p>
        <details>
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
            <li><a href={model.control.zipUrl} target="_blank" rel="noreferrer">Open official FDA control archive URL (new tab)</a> (rolling archive; verify the reviewed fingerprint)</li>
          </ul>
        </details>
      </>}
  </section>;
}
