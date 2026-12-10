import receipt from '../../lanes/g-fda-name-review-registry-20261210/receipt.json';

const n=receipt.candidateRows.length;
const noMatches=receipt.candidateRows.filter(r=>r.lookupStatus==='no-exact-match').length;
const checked=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'})
  .format(new Date(receipt.checkedOn+'T00:00:00Z'));

export function NameReviewRegistryCheck(){
 return <details>
   <summary>FDA lookup for eight historical name candidates</summary>
   <section aria-labelledby="historical-name-registry-check">
    <h3 id="historical-name-registry-check">Eight historical identifiers checked, none matched</h3>
    <p>On <time dateTime={receipt.checkedOn}>{checked}</time>, openFDA returned no exact device registration or listing match for {noMatches} of {n} identifier candidates that the earlier check omitted. The same query matched the known Stago identifier 2245451 as a control.</p>
    <p>This is a dated registry check, not a historical identity decision. All eight remain unresolved and excluded from the reported manufacturer selection. The check does not tell us whether a site existed, belonged to Stago, or had imports. It stays the same when archive filters change.</p>
    <p>Names and country codes below are as reported in the historical archive.</p>
    <ul>{receipt.candidateRows.map(row=><li key={row.fei}>
     <a href={row.url} target="_blank" rel="noreferrer">FDA lookup: {row.fei}</a>
     {' · '}{row.reportedNames.join(', ')} ({row.reportedManufacturerCountryCodes.join(', ')}).
    </li>)}</ul>
    <p><a href="https://open.fda.gov/apis/device/registrationlisting/" target="_blank" rel="noreferrer">FDA Device Registrations and Listings source scope</a>. The live query link may return newer results.</p>
   </section>
 </details>;
}
