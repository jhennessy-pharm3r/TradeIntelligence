import type {Route} from './model';
import {frenchLegalHistoryFor,type FrenchLegalHistory,type FrenchHistoryObservation} from './fr-legal-history';

type Audit=FrenchLegalHistory['sourceAudits'][number];

function Observation({entry}:{entry:FrenchHistoryObservation}){
  switch(entry.kind){
    case 'published-name':
      return <><strong>Name in the published notice:</strong> {entry.name}. Registered seat: {entry.office}; trade and companies register: {entry.register}.</>;
    case 'registered-seat-transfer':
      return <><strong>Registered-seat transfer effect reported:</strong> The earlier seat entry in {entry.from?.municipality},
        {' '}SIRET {entry.from?.siret}, is marked closed; the new seat entry in {entry.to?.municipality},
        {' '}SIRET {entry.to?.siret}, has this administrative start date. This is not a name-change date.</>;
    case 'indexed-deposits':
      return <><strong>Filed acts indexed:</strong> The RNE lists {entry.documentCount} deposits on this date: a previous-seat list,
        a certified modification decision and updated statutes. The exact document routes returned HTTP 500.
        The deposit date is not the date of any underlying decision, signature or legal effect.</>;
    case 'profile-update':
      return <><strong>Register profile update:</strong> The RNE profile displays this update date, not an event or publication date.</>;
    case 'register-capture':
      return <><strong>Exact government register lookup captured:</strong> The SIREN lookup displayed {entry.name} on this date.
        This is an observation, not a legal-name effective date.</>;
    default:return null;
  }
}

function SourceAudit({audit}:{audit:Audit}){
  return <details>
    <summary>Audit {audit.locator}</summary>
    <dl>
      <dt>Original captured (UTC)</dt><dd><time dateTime={audit.capturedOn}>{audit.capturedOn}</time></dd>
      <dt>Original length</dt><dd>{audit.bytes.toLocaleString('en-US')} bytes</dd>
      <dt>Original SHA-256</dt><dd><code>{audit.sha256}</code></dd>
    </dl>
    <p><a href={audit.auditUrl} target="_blank" rel="noreferrer">Open official source (new tab)</a>
      {audit.originalUrl!==audit.auditUrl&&<> · <a href={audit.originalUrl} target="_blank" rel="noreferrer">Open exact original API locator (new tab)</a></>}.</p>
  </details>;
}

function LegalHistory({row,open}:{row:FrenchLegalHistory;open:boolean}){
  const sources=new Map(row.sourceAudits.map(source=>[source.id,source]));
  return <details className="catalogue-reader" open={open}>
    <summary>{row.presentedName} · SIREN {row.siren}</summary>
    <p>French legal-unit evidence for this exact SIREN only. Matching names do not prove that another entity is the same company.
      This history does not establish ownership, an external trading relationship or a physical operating site.</p>
    <ol aria-label={`Dated observations for SIREN ${row.siren}`}>
      {row.timeline.map(entry=><li key={entry.kind+'-'+entry.date}>
        <p><time dateTime={entry.date}>{entry.date}</time> · <Observation entry={entry}/></p>
        <p><small>{entry.sources.map(id=>{const a=sources.get(id);return a&&<span key={id} style={{display:'block'}}>{a.publisher} · {a.locator}</span>;})}</small></p>
      </li>)}
    </ol>
    <p><strong>Not established:</strong> The precise rename adoption, signature and legal effective dates. The two names were reported
      for this SIREN on different dates; this is not proof of the date the legal name changed.</p>
    {row.sourceAudits.map(audit=><SourceAudit key={audit.id} audit={audit}/>)}
    <p>Limited administrative facts adapted from public records, not an official extract. DILA/BODACC: <a href="https://www.data.gouv.fr/dataservices/api-bulletin-officiel-des-annonces-civiles-et-commerciales-bodacc" target="_blank" rel="noreferrer">open-data terms (new tab)</a>.
      INPI/RNE: <a href="https://data.inpi.fr/content/editorial/licences_reutilisation_donnees_inpi" target="_blank" rel="noreferrer">reuse terms (new tab)</a>.
      DINUM: <a href="https://www.data.gouv.fr/dataservices/api-recherche-dentreprises" target="_blank" rel="noreferrer">public API reference (new tab)</a>.</p>
  </details>;
}

export function FrLegalHistory({route}:{route:Route}){
  const view=frenchLegalHistoryFor(route);
  if(!view?.rows.length)return null;
  return <section aria-labelledby="fr-legal-history-heading">
    <h3 id="fr-legal-history-heading">Legal names and registered-seat history</h3>
    <p>Separate legal units. Search a full reported name, SIREN or registered-seat SIRET to reveal a matching history.</p>
    {view.rows.map(row=><LegalHistory key={row.siren+':'+view.query} row={row} open={!!view.query}/>)}
  </section>;
}
