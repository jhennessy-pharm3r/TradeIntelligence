import {routeHref,type Route} from './model';
import {frSireneEvidence,frSireneEvidenceMode,type FrSireneCapture} from './fr-sirene-establishments';

function Capture({source}:{source:FrSireneCapture}){
  return <details>
    <summary>Audit source for {source.queryKey}</summary>
    <dl>
      <dt>Original API locator</dt><dd><code>{source.sourceLocator}</code></dd>
      <dt>API SHA-256</dt><dd><code>{source.sha256}</code></dd>
    </dl>
    <ul>
      <li><a href={source.url} target="_blank" rel="noreferrer">Open exact API endpoint (new tab)</a></li>
      <li><a href={source.indexedAuditPage} target="_blank" rel="noreferrer">Open indexed Annuaire locator (new tab)</a></li>
    </ul>
  </details>;
}

function ActivityCode({value}:{value:{naf2008:string;naf2025:string}}){
  return <><dt>NAF 2008 code</dt><dd>{value.naf2008}</dd>
    <dt>NAF 2025 code</dt><dd>{value.naf2025}</dd></>;
}

export function FrSireneEstablishments({route}:{route:Route}){
  const mode=frSireneEvidenceMode(route);
  if(mode==='none')return null;
  const view=frSireneEvidence(route);
  return <section className="ledger" aria-labelledby="fr-sirene-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="fr-sirene-title">French Sirene register evidence</h2>
    {mode==='entry'?<p>See selected French establishment entries and their separately identified legal unit. This is not a site inventory.</p>:
      <p>The jurisdiction is France. Search here is a literal match on selected registry fields. These records do not enter published findings, totals or exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:mode==='entry'?'FR':'',record:''})}>
      {mode==='entry'?'View French Sirene evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {mode==='support'&&(!view?<p>The reviewed French register evidence is unavailable.</p>:
      view.rows.length===0?<p className="empty">No selected Sirene records match this search. This does not establish absence from the register.</p>:
      <>
        <p>A SIRET identifies a registry establishment; its first nine digits are the SIREN of the legal unit. A registered municipality and creation date do not establish a physical site or its start of operations. Common municipality does not resolve co-location or separate facilities. No company ownership, current activity or FDA FEI match is established.</p>
        <p>NAF 2008 was the classification in use at capture. NAF 2025 was shown in advance; the edition applies from <time dateTime={view.naf2025EditionFrom}>{view.naf2025EditionFrom}</time>. Neither code is proof of site operations or its start date. <a href={view.sources.nafEditionReference} target="_blank" rel="noreferrer">Insee classification reference (new tab)</a></p>
        <article className="catalogue-reader" aria-labelledby="fr-sirene-unit">
          <h3 id="fr-sirene-unit">Common legal unit: SIREN {view.legalUnit.siren}</h3>
          <dl><dt>Registered name</dt><dd>{view.legalUnit.legalName}</dd>
            <dt>Legal form</dt><dd>SAS (registry code {view.legalUnit.legalFormCode})</dd>
            <ActivityCode value={view.legalUnit.activityCode}/>
          </dl>
          <Capture source={view.unitSource}/>
        </article>
        <section aria-labelledby="fr-sirene-entries">
          <h3 id="fr-sirene-entries">Selected establishment entries</h3>
          {view.rows.map(({row,source})=><article className="catalogue-reader" key={row.siret} aria-labelledby={'siret-'+row.siret}>
            <h4 id={'siret-'+row.siret}>SIRET {row.siret}</h4>
            <dl>
              <dt>NIC</dt><dd>{row.nic}</dd>
              <dt>Register entry type</dt><dd>Secondary establishment</dd>
              <dt>Registered municipality</dt><dd>{row.registryMunicipalityLabel}</dd>
              <dt>Registry creation date</dt><dd><time dateTime={row.registryCreationDate}>{row.registryCreationDate}</time></dd>
              <ActivityCode value={row.activityCode}/>
            </dl>
            <Capture source={source}/>
          </article>)}
        </section>
        <p>{view.sources.source}, published by {view.sources.publisher}, reports Sirene data from {view.sources.registryProducer}. <a href={view.sources.sireneDataset} target="_blank" rel="noreferrer">{view.sources.sireneDataLicence} (new tab)</a>. Only selected registry facts are displayed, not the response bodies or directory pages.</p>
        <p>Exact original API response bytes were hashed on two matching captures beginning {view.sources.downloadStartedUtc.map((date,i)=><span key={date}>{i?' and ':''}<time dateTime={date}>{date}</time></span>)}. Annuaire directory pages were checked in the official index only; their HTML was not captured or hashed.</p>
      </>)}
  </section>;
}
