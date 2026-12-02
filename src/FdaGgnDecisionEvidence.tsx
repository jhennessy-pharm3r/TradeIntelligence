import {routeHref,type Route} from './model';
import {fdaGgnEvidence,fdaGgnMode} from './fda-ggn-decisions';

const Dated=({date}:{date:string})=><time dateTime={date}>{date}</time>;

export function FdaGgnDecisionEvidence({route}:{route:Route}){
  const mode=fdaGgnMode(route);
  if(mode==='none')return null;
  const view=fdaGgnEvidence(route);
  return <section className="ledger" aria-labelledby="fda-ggn-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="fda-ggn-title">Selected historical FDA GGN decisions</h2>
    {mode==='entry'?<p>Read the three selected U.S. decision records and how to verify them.</p>:
      <p>Search here matches selected FDA fields as written. This evidence is separate from published findings, totals and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:mode==='entry'?'US':'',record:''})}>
      {mode==='entry'?'View U.S. FDA GGN decisions':'Return to all evidence jurisdictions'}
    </a></p>
    {view&&(view.rows.length===0?<p className="empty">No selected FDA GGN decisions match this search. This does not establish absence from FDA records.</p>:
      <>
        <p>Each row is one dated 510(k) decision as reported by the {view.publisher}, not a current legal or commercial status. The FDA archive and the individual FDA pages are two forms of the same decisions from one publisher.</p>
        <p>GGN is an FDA product classification code, not a link to an exact catalogue product, REF, DI, site, partner or shipment.</p>
        {view.rows.map(row=><article className="catalogue-reader" key={row.kNumber} aria-labelledby={'ggn-'+row.kNumber}>
          <h3 id={'ggn-'+row.kNumber}>{row.kNumber}</h3>
          <dl>
            <dt>Device name as filed</dt><dd>{row.deviceNameAsFiled}</dd>
            <dt>Applicant as filed</dt><dd>{row.applicantAsFiled}</dd>
            <dt>Decision date</dt><dd><Dated date={row.decisionDate}/></dd>
            <dt>FDA decision</dt><dd>Substantially Equivalent ({row.decisionCode})</dd>
            <dt>Submission type</dt><dd>{row.submissionType}</dd>
            <dt>FDA product code</dt><dd>{row.productCode}</dd>
          </dl>
          <details><summary>Audit original FDA evidence for {row.kNumber}</summary>
            <dl>
              <dt>Archive locator</dt><dd>{view.archive.member}, logical record {row.archiveRecordNumber} (header is record 1).</dd>
              <dt>Archive member date</dt><dd><Dated date={view.archive.memberDate}/> (not the decision date).</dd>
              <dt>Original bytes captured</dt><dd><Dated date={view.capturedOn}/></dd>
              <dt>FDA archive SHA-256</dt><dd><code>{view.archive.sha256}</code></dd>
              <dt>Individual FDA page SHA-256</dt><dd><code>{row.source.sha256}</code></dd>
            </dl>
            <p><a href={row.source.url} target="_blank" rel="noreferrer">Open exact FDA record for {row.kNumber} (new tab)</a></p>
            <p>The FDA may update the bulk archive. The fingerprint is for the capture shown above.</p>
            <p><a href={view.archive.url} target="_blank" rel="noreferrer">Open FDA bulk archive (new tab)</a></p>
          </details>
        </article>)}
      </>)}
  </section>;
}
