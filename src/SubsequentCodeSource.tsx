import type {SubsequentCodeLinkEvidence} from './stago-subsequent-code-evidence';

/** The linked listing/application is a separate record from the original
 * FDA field that supports this relationship. Keep the proof in the app. */
export function SubsequentCodeSource({evidence}:{evidence:SubsequentCodeLinkEvidence}){
  const expected='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID='+evidence.application;
  const exactSource=/^K[0-9]{6}$/.test(evidence.application)&&evidence.sourceUrl===expected;
  return <details>
    <summary>Original FDA source details</summary>
    <p>FDA 510(k) detail for {evidence.application} · Subsequent Product Code field</p>
    <p>FDA decision: <time dateTime={evidence.decisionDate}>{evidence.decisionDate}</time>.
      {' '}Source checked: <time dateTime={evidence.observedOn}>{evidence.observedOn}</time>.</p>
    <p>Primary code: {evidence.primaryCode}. Additional code supporting this link: {evidence.reportedCode}.</p>
    <p>Original source locator: document line {evidence.sourceLine} in the checked copy.</p>
    {exactSource&&<a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">
      Open original FDA detail for {evidence.application} (new tab)
    </a>}
  </details>;
}
