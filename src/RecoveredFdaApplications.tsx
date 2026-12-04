import type {Route} from './model';
import {recoveredApplicationCount,recoveredApplicationLinkCount,selectRecoveredApplications,recoveredListingHref} from './stago-application-gap';
import {selectListingDirectory} from './stago-listing-directory';

export function RecoveredFdaApplications({route}:{route:Route}){
  if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='US')||!recoveredApplicationCount)return null;
  const matches=selectRecoveredApplications(route);
  const exact=/^K\d{6}$/i.test(route.q.trim())&&matches.length===1?matches[0]:undefined;
  if(route.q&&!matches.length)return null;
  const directory=exact?selectListingDirectory({page:'products',q:exact.row.application,jurisdiction:'US',record:''}):null;
  return <section className="ledger" aria-labelledby="recovered-fda-applications">
    <p className="kicker">SUPPORTING EVIDENCE · EXACT APPLICATION REFERENCES</p>
    <h2 id="recovered-fda-applications">Recovered FDA application references</h2>
    <p>{recoveredApplicationCount} original FDA decisions with {recoveredApplicationLinkCount} exact application-number and primary-code links to the pinned listing directory. These decisions are included once in the Additional FDA 510(k) decisions register, not in published findings.</p>
    <p>Historical applicant and listed establishment are separate reported roles. Neither a transfer nor a current holder, commercial variant, REF, DI, manufacturing site, material, or authorization is established by this reference.</p>
    {!exact?<p>Search the application number, applicant or a linked listed name in Products, then open the full country reader for the exact decision. {matches.length} recovered decision{matches.length===1?'':'s'} match this search.</p>:<article className="catalogue-reader" aria-label={'Recovered decision '+exact.row.application}>
      <h3>{exact.row.application} · {exact.row.deviceName}</h3>
      <dl>
        <dt>Original applicant as filed</dt><dd>{exact.row.applicant}</dd>
        <dt>Decision date</dt><dd><time dateTime={exact.row.decisionDate}>{exact.row.decisionDate}</time></dd>
        <dt>FDA decision code (as filed)</dt><dd>{exact.row.decisionCode}</dd>
        <dt>FDA primary product code</dt><dd>{exact.row.productCode}</dd>
        <dt>Submission type</dt><dd>{exact.row.submissionType}</dd>
        <dt>Verified current application holder</dt><dd>Unknown — not established by these records</dd>
        <dt>Exact commercial product identity</dt><dd>Unresolved</dd>
      </dl>
      {exact.row.htmlNameSpacingDifference&&<p>Source discrepancy: the original archive preserves two spaces after PTT in the printed name; the FDA detail page displays one. Both readings are retained in the audit; no name equivalence is inferred.</p>}
      <h4>Referenced listing combinations</h4>
      <ul>{exact.listings.map(l=>{
        const linked=directory?.find(d=>d.id===l.id)?.detail;
        return <li key={l.id}>{l.label} — {l.establishment}, FEI {l.fei}, {l.code}. Reported registration roles: {l.reportedRoles.join('; ')} . <a href={recoveredListingHref(l.id)}>Select exact listing {l.id}</a>{linked&&<> · <a href={linked.href}>{linked.label}</a></>}</li>;
      })}</ul>
      <p>The registration and listing directory on this page includes all matching reported combinations, including different codes. Only the exact primary-code matches are linked above.</p>
      <details><summary>Audit original FDA decision</summary>
        <dl><dt>Archive member</dt><dd><code>{exact.archive.member}</code>, logical record {exact.row.recordNumber} (header is record 1)</dd>
          <dt>Archive member date</dt><dd>{exact.archive.memberDate}</dd><dt>Retrieved date</dt><dd>{exact.archive.capturedOn}</dd>
          <dt>Archive SHA-256</dt><dd><code style={{overflowWrap:'anywhere'}}>{exact.archive.sha256}</code></dd></dl>
        <a href={exact.archive.url} target="_blank" rel="noreferrer">Open original FDA archive (new tab)</a>
      </details>
    </article>}
  </section>;
}
