import {routeHref,type Route} from './model';
import {getMhraGuidance,mhraGuidanceMode} from './mhra-pard-guidance';

const pretty=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const When=({date}:{date:string})=><time dateTime={date}>{pretty.format(new Date(date+'T00:00:00Z'))}</time>;

export function MhraPardGuidance({route}:{route:Route}){
  const mode=mhraGuidanceMode(route);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const evidence=getMhraGuidance(route);
  return <section className="ledger" aria-labelledby="mhra-pard-guidance-title">
    <p className="kicker">DATED UNITED KINGDOM GUIDANCE · NOT A COMPANY ASSESSMENT</p>
    <h2 id="mhra-pard-guidance-title">United Kingdom device register guidance</h2>
    {entry?<p>Read how the MHRA describes its public device register, separately from the U.S. FDA reference.</p>:null}
    <p><a href={routeHref({...route,jurisdiction:entry?'GB':'',record:''})}>
      {entry?'Read United Kingdom device register guidance':'Return to all evidence jurisdictions'}
    </a></p>
    {evidence&&<>
      <p>The Public Access Registration Database (PARD) lists registration information. In the reviewed guidance, registration does not establish MHRA accreditation, certification, approval or endorsement.</p>
      <p><strong>{evidence.publisher} / GOV.UK:</strong> Guidance first published <When date={evidence.firstPublishedDate}/> and last updated <When date={evidence.guidanceLastUpdatedDate}/> in the version reviewed. These are publication dates, not statutory or effective dates, and this reference does not state current law.</p>
      <p>No individual registry record, company, device, permission to market, or compliance is assessed. This reference is not counted in published findings, source counts, or exports.</p>
      <details className="catalogue-reader">
        <summary>Audit the reviewed MHRA guidance</summary>
        <p>{evidence.title}</p>
        <dl>
          <dt>Source locator</dt><dd>{evidence.source.locator}</dd>
          <dt>Original Content API captured</dt><dd><When date={evidence.verifiedOn}/></dd>
          <dt>Content API SHA-256</dt><dd><code>{evidence.source.sha256}</code></dd>
        </dl>
        <p>The fingerprint is for the official GOV.UK Content API response, not the changing public-page wrapper.</p>
        <p><a href={evidence.source.publicUrl} target="_blank" rel="noreferrer">Open the GOV.UK guidance (new tab)</a> · <a href={evidence.source.apiUrl} target="_blank" rel="noreferrer">Open the official Content API (new tab)</a></p>
        <p>Guidance facts attributed to {evidence.reuse.attribution} under the <a href={evidence.reuse.licence} target="_blank" rel="noreferrer">Open Government Licence v3 (new tab)</a>. This does not include PARD data.</p>
      </details>
    </>}
  </section>;
}
