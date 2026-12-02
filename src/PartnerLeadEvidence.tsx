import type {Route} from './model';
import {partnerLeadCoverageFor,partnerLeadReceiptHref} from './partner-lead-evidence';
import './catalogue-source-reader.css';
import './partner-lead-evidence.css';

export function PartnerLeadEvidence({route}:{route:Route}){
  const evidence=partnerLeadCoverageFor(route);
  if(!evidence)return null;
  return <section className="ledger catalogue-reader partner-lead-reader" aria-labelledby="partner-lead-evidence">
    <p className="kicker">SUPPORTING EVIDENCE · FIXED REVIEW</p>
    <h2 id="partner-lead-evidence">Source checks for potential trading partners</h2>
    <p><strong>{evidence.leads.length} role leads reviewed; none met the requirements to count as a verified external partner.</strong> This is not evidence that Stago has no external partners.</p>
    <details>
      <summary>Why the six role leads were not counted</summary>
      <p>Each lead needs a verified Stago commercial role, an exact legal identity, proof the entity was outside the group at the relevant date, and an eligible source. This review is separate from the findings and partner counts.</p>
      <div className="catalogue-reader-grid">
        {evidence.leads.map(lead=><article className="catalogue-reader-panel" key={lead.id} aria-label={lead.name}>
          <h3>{lead.name}</h3>
          <p className="partner-lead-context">{lead.context}</p>
          <p>{lead.role}</p>
          <p><strong>Why it is held:</strong> {lead.hold}</p>
          <p><strong>What would verify it:</strong> {lead.next}</p>
          <details>
            <summary>Source details for {lead.name}</summary>
            <ul>{lead.sources.map(source=><li key={source.locator}>
              <strong>{source.publisher} · {source.type}</strong>
              {('portal' in source)&&<span>Hosted by {source.portal}</span>}
              <span>{source.access==='official-index'?'Official index only; original not verified':
                source.access==='original-bytes'?'Original verified':'Reviewed first-party record'}</span>
              <span>{source.dateMeaning}{source.date&&<>: <time dateTime={source.date}>{source.date}</time></>}</span>
              <span>{source.locator}</span>
            </li>)}</ul>
          </details>
        </article>)}
      </div>
      <p>Reviewed <time dateTime={evidence.reviewedOn}>{evidence.reviewedOn}</time>. <a href={partnerLeadReceiptHref} target="_blank" rel="noreferrer">Open the reviewed cohort receipt (new tab)</a>.</p>
    </details>
  </section>;
}
