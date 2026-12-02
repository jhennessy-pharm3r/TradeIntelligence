import {routeHref,type Route} from './model';
import {ukStagoEvidence,ukStagoEvidenceMode} from './uk-stago-company-register';

const auditLabels:Readonly<Record<string,string>>={
  'overview.html':'Companies House overview',
  'history.html':'Companies House incorporation index',
  'filing.pdf':'Companies House incorporation certificate, page 1',
};
const Dated=({date}:{date:string})=><time dateTime={date}>{date}</time>;

export function UkStagoCompanyRegister({route}:{route:Route}){
  const mode=ukStagoEvidenceMode(route);
  if(mode==='none')return null;
  const view=ukStagoEvidence(route);
  const isEntry=mode==='entry';
  return <section className="ledger" aria-labelledby="uk-register-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="uk-register-title">United Kingdom company register evidence</h2>
    {isEntry?<p>See one Companies House record and its separately documented incorporation and industry classification.</p>:
      <p>Search here is a literal match on selected register fields. This evidence is separate from published findings, totals and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:isEntry?'GB':'',record:''})}>
      {isEntry?'View United Kingdom register evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!isEntry&&(!view?<p className="empty">No selected UK register records match this search. This does not establish absence from the register.</p>:
      <article className="catalogue-reader" aria-labelledby="uk-register-company">
        <h3 id="uk-register-company">{view.companyOverview.registeredNameAsDisplayed}</h3>
        <dl>
          <dt>Register and issuer</dt><dd>{view.issuer}, United Kingdom</dd>
          <dt>Company number</dt><dd>{view.companyOverview.companyNumber}</dd>
          <dt>Company type in overview</dt><dd>{view.companyOverview.companyTypeAsDisplayed}</dd>
          <dt>Incorporated on</dt><dd><Dated date={view.companyOverview.incorporationDate}/>, as reported by the register overview.</dd>
          <dt>Incorporation filing row</dt><dd>{view.incorporationIndex.filingCategoryCode}, <Dated date={view.incorporationIndex.indexRowDate}/> (filing history, page 3).</dd>
          <dt>Incorporation certificate</dt><dd>PDF page {view.incorporationCertificate.physicalPage}, dated <Dated date={view.incorporationCertificate.certificateDate}/>. It names {view.incorporationCertificate.companyNameAsPrinted} as a {view.incorporationCertificate.companyType} and prints company number {view.incorporationCertificate.companyNumberAsPrinted} without the overview’s leading zero. The exact filing link and matching corporate details support the identity match.</dd>
          <dt>Industry classification (SIC)</dt><dd>{view.companyOverview.registeredSic.map(s=><span key={s.code}>{s.code} · {s.labelAsDisplayed}</span>)}. From the overview at capture, not from the 2005 filing or evidence of what the company does.</dd>
        </dl>
        <p>This evidence does not establish current legal standing, authorization or actual operations, or any parent, subsidiary, trading partner or physical site relationship.</p>
        <p>Selected register facts attributed to Companies House. Original materials are not reproduced. <a href={view.rights.publisherGuidance} target="_blank" rel="noreferrer">Companies House reuse guidance (new tab)</a>.</p>
        {view.provenance.map((source)=><details key={source.source}>
          <summary>Audit {auditLabels[source.source]}</summary>
          <dl><dt>Original record location</dt><dd>{source.locator}</dd>
             <dt>Two matching original captures (UTC)</dt><dd>{source.retrievalStartedUtc.map((stamp,i)=><span key={i}>{i?' and ':''}<Dated date={stamp}/></span>)}</dd>
             <dt>Original SHA-256</dt><dd><code>{source.sha256}</code></dd>
          </dl>
          <p><a href={source.url+(source.source==='filing.pdf'?'#page='+view.incorporationCertificate.physicalPage:'')} target="_blank" rel="noreferrer">Open original {auditLabels[source.source]} (new tab)</a></p>
        </details>)}
      </article>)}
  </section>;
}
