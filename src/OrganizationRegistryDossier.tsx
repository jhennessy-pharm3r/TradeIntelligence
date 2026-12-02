import type {RegistryDossier} from './organization-registry-dossiers';

const shortDate=(value:string)=>value.slice(0,10);
const cohort='https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/0fc86589fec04e1ac7e41a6f1d17d8dc8e1a5d90/docs/lanes/b-c-organization-identifier-cohort.md';

export function OrganizationRegistryDossier({entry,link}:{entry:RegistryDossier;link:(q:string)=>string}){
  const heading=entry.id.replaceAll(':','-');
  const f=entry.facts;
  return <section className="catalogue-reader" aria-labelledby={heading}>
    <h4 id={heading}>{f.nameAsPublished}</h4>
    {entry.kind==='brazil'?<BrazilNotice entry={entry}/>:<SwissLegalUnit entry={entry}/>}
    <p><a href={link(entry.leadId)}>Discovery lead {entry.leadId}</a></p>
  </section>;
}

function BrazilNotice({entry}:{entry:Extract<RegistryDossier,{kind:'brazil'}>}){
  const f=entry.facts;
  return <>
    <dl>
      <dt>Evidence type</dt><dd>Historical official notice, Brazil</dd>
      <dt>Establishment CNPJ as published</dt><dd>{f.cnpjAsPublished}</dd>
      <dt>Gazette publication</dt><dd><time dateTime={f.publicationDate}>{f.publicationDate}</time></dd>
      {f.amendmentSignatureDateAsReported&&<><dt>Amendment signature as reported</dt>
        <dd><time dateTime={f.amendmentSignatureDateAsReported}>{f.amendmentSignatureDateAsReported}</time></dd></>}
      <dt>Issuer and locator</dt><dd>Fundação Hemocentro de Brasília, Diário Oficial do Distrito Federal (via SINJ) · issue {f.issue}, printed page {f.printedPage} · process {f.process}</dd>
      <dt>Published notice</dt><dd>{f.heading}</dd>
    </dl>
    <p>The two notices use distinct establishment CNPJs under the same root. The notices do not establish headquarters or branch designation, the company’s legal history, current registration, or an exact physical-site match. Notice dates are not company dates.</p>
    <details><summary>Source audit for CNPJ {f.cnpjAsPublished}</summary>
      <p>Selected facts only; the original HTML is not reproduced.</p>
      <p><a href={entry.source.url} target="_blank" rel="noreferrer">Open official gazette (new tab)</a>{' · '}
        <a href={cohort} target="_blank" rel="noreferrer">Read source and reuse review (new tab)</a>.</p>
    </details>
  </>;
}

function SwissLegalUnit({entry}:{entry:Extract<RegistryDossier,{kind:'swiss'}>}){
  const f=entry.facts;
  const observed=shortDate(entry.sources[0].serverResponseDateUtc);
  return <>
    <dl>
      <dt>Evidence type</dt><dd>Legal unit, Swiss commercial register</dd>
      <dt>EHRAID</dt><dd>{f.identifiers.EHRAID}</dd>
      <dt>CHID</dt><dd>{f.identifiers.CHID}</dd>
      <dt>UID</dt><dd>{f.identifiers.UID}</dd>
      <dt>Registered domicile</dt><dd>Municipality: {f.registeredDomicileMunicipality}; postal locality: {f.registeredDomicilePostalLocality} {f.registeredDomicilePostcode}.</dd>
      <dt>Capture date (UTC)</dt><dd><time dateTime={observed}>{observed}</time></dd>
      <dt>Effective or incorporation date</dt><dd>Not established by these records.</dd>
      <dt>Source and locator</dt><dd>Federal Commercial Registry Office, Zefix via Swiss Federal Archives LINDAS. One exact legal-name result and one identifier lookup of Zefix resource {f.identifiers.EHRAID}.</dd>
    </dl>
    <p>These are three identifiers for one legal unit. A registered domicile is not evidence of occupancy, an operating site, ownership or legal status today.</p>
    <details><summary>Source audit for Zefix {f.identifiers.EHRAID}</summary>
      <p>Adapted register facts with source attribution. The first result supplies the legal name; the second checks the identifiers and domicile against the same entity.</p>
      <p><a href={f.registryLegalUnit} target="_blank" rel="noreferrer">Open Zefix record (new tab)</a>{' · '}
        <a href={entry.reuse.federalDatasetMetadata} target="_blank" rel="noreferrer">Open federal dataset metadata (new tab)</a>{' · '}
        <a href={entry.reuse.federalDatasetRights} target="_blank" rel="noreferrer">Open source-credit terms (new tab)</a>{' · '}
        <a href={cohort} target="_blank" rel="noreferrer">Read source and reuse review (new tab)</a>.</p>
    </details>
  </>;
}
