import {useEffect,useRef,useState} from 'react';
import {routeHref,type Route} from './model';
import {OrganizationRegistryDossier} from './OrganizationRegistryDossier';
import {HistoricalFdaFirmEvidence} from './HistoricalFdaFirmEvidence';
import {historicalFdaFirmEvidenceFor} from './historical-fda-firm-evidence';
import {registryDossiersFor,registryEvidenceNote} from './organization-registry-dossiers';
import {dispositions,rosterCandidatesFor,rosterMode,rosterObservation,rosterProvenance,rosterQuery,rosterScope,
  unlinkedRosterObservations,type Candidate,type Disposition,type Observation,type ProvenanceKey} from './organization-candidate-roster';

const countries=new Intl.DisplayNames(['en'],{type:'region'});
const handoff='https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/d99573aea54a08715850491fb58068accbe2f7f1/';
const grain:Record<string,string>={
  regulator_filed_address_label:'FDA filed establishment label',
  historical_refusal_manufacturer_address_label:'Historical FDA refusal manufacturer label',
  registered_establishment_label:'Filed register establishment label',
  legal_company_registration:'Legal company registration record',
  historical_registered_office_correction:'Historical registered-office correction',
  historical_legal_name_registration:'Historical legal-name registration',
};
const publishers:Record<ProvenanceKey,string>={
  fda:'U.S. FDA registration archive',fr1:'Insee Sirene, via DINUM',fr2:'Insee Sirene, via DINUM',
  fr_new_exact_selectors:'Insee Sirene, via DINUM',gb:'Companies House',es:'Agencia Estatal Boletín Oficial del Estado',
  ie:'Irish Companies Registration Office',ca:'Stago issuer statements', 'ie-refusal':'U.S. FDA refusal archive',
};
const reason:Record<string,string>={
  exact_fei:'The reviewed FDA facility-type record has this exact identifier. It is not a verified operating site.',
  exact_siret_and_independent_registered_label_agrees:'An exact French record corroborates the administrative label only. No operating-site or legal-control claim.',
  historical_refusal_exact_fei_only:'This identifier occurs in a dated refusal, not the weekly establishment cohort.',
  sirene_context_no_roster_crosswalk:'Separate registered evidence exists, but does not verify this roster label.',
  near_name_not_same_location:'Similar name only. The other Agro-Bio registered seat does not resolve this candidate.',
  issuer_acquisition_context_only:'The issuer’s historical acquisition statement is only context for this lead.',
  registered_address_disagrees:'The legal name agrees, but the filed and discovery address labels differ. No address link accepted.',
  historical_gazette_only:'Two dated Gazette notices describe one historical correction, not a current address.',
  issuer_historical_context_only:'A separate issuer chronology exists. No exact government entity or address link was made.',
  legal_name_correspondence_only:'The company register corroborates the name, not the roster address.',
  fda_snapshot_no_f_record:'No exact facility-type row was found in the checked FDA snapshot.',
  reuse_not_verified:'Public access was verified, but an applicable reuse basis was not established.',
  scoped_federal_name_nonmatch:'One exact-name check found no match in the active Canadian federal snapshot only.',
  reuse_restricted:'The reviewed Portuguese portal terms restrict commercial use or modification.',
  ordinary_public_query_blocked:'The checked official Swiss query did not return an eligible original.',
  historical_recall_lead_not_replayed:'The legacy recall pointer has not been independently replayed for this exact FDA identifier.',
  frozen_discovery_label_without_exact_public_admission:'Discovery lead only. This batch did not admit an exact original for it.',
};
const namespaces:Record<string,string>={
  'us-fda:fei':'FDA FEI','fr-sirene:siret':'SIRET','gb-companies-house:number':'Companies House number',
  'es-barcelona-registry:sheet':'Barcelona registry sheet','ie-cro:company':'CRO company number',
};
const fieldDates:Record<string,string>={
  memberPackagedOnUnzoned:'FDA member packaging date (time zone not stated)',
  registrationExpiryYearAsFiled:'Expiry year as filed',refusalRecordedOn:'Refusal recorded on',
  legalUnitCreationAsFiled:'Legal-unit creation field',establishmentCreationAsFiled:'Establishment creation field',
  capturedOnUtc:'Retrieved on (UTC)', incorporationAsFiled:'Incorporation date as recorded',
  registeredNameChangeAsFiled:'Registered name-change date', gazettePublishedOn:'Gazette publication',
};

function ObservationFacts({entry}:{entry:Observation}){
  const provenance=rosterProvenance[entry.provenance as ProvenanceKey];
  return <div className="catalogue-reader">
    <h4>{entry.nameAsFiled}</h4>
    <dl>
      <dt>Evidence type</dt><dd>{grain[entry.grain]}</dd>
      <dt>Record key</dt><dd>{namespaces[entry.recordKey.namespace]} · {entry.recordKey.value}</dd>
      <dt>Evidence jurisdiction</dt><dd>{countries.of(entry.evidenceJurisdiction)}</dd>
      {entry.addressCountryAsFiled&&<><dt>Address country as filed</dt><dd>{countries.of(entry.addressCountryAsFiled)}</dd></>}
      {entry.separateRegistrationNumberAsFiled&&<><dt>FDA registration number as filed</dt><dd>{entry.separateRegistrationNumberAsFiled}</dd></>}
      {entry.legalUnitKey&&<><dt>Registered legal unit (SIREN)</dt><dd>{entry.legalUnitKey.value}</dd></>}
      {entry.registeredMunicipalityAsFiled&&<><dt>Registered municipality as filed</dt><dd>{entry.registeredMunicipalityAsFiled}</dd></>}
      {entry.registeredTypeAsFiled&&<><dt>Register designation</dt><dd>{entry.registeredTypeAsFiled.replaceAll('_',' ')}</dd></>}
      {entry.previousNameAsFiled&&<><dt>Earlier legal name as filed</dt><dd>{entry.previousNameAsFiled}</dd></>}
      {Object.entries(entry.dateFields).map(([key,value])=>Array.isArray(value)?
        value.map(notice=><div key={notice.noticeNumber}><dt>Notice {notice.noticeNumber}</dt><dd>
          Recorded <time dateTime={notice.recordedOn}>{notice.recordedOn}</time>; published <time dateTime={notice.publishedOn}>{notice.publishedOn}</time>.
        </dd></div>):
        <div key={key}><dt>{fieldDates[key]}</dt><dd><time dateTime={String(value)}>{String(value)}</time></dd></div>)}
      <dt>Source</dt><dd>{publishers[entry.provenance as ProvenanceKey]}</dd>
    </dl>
    {entry.grain==='historical_registered_office_correction'&&<p>Adapted facts, not an official gazette reproduction. <a href="https://www.boe.es" target="_blank" rel="noreferrer">Basado en datos de la Agencia Estatal Boletín Oficial del Estado</a>.</p>}
    <details>
      <summary>Audit facts for {entry.recordKey.value}</summary>
      {'receipt' in provenance?<p><a href={handoff+provenance.receipt} target="_blank" rel="noreferrer">Open pinned review receipt (new tab)</a>. SHA-256 <code>{provenance.sha256}</code>.</p>:
      <>
        <p>Selected Sirene administrative facts only. <a href={provenance.dataset} target="_blank" rel="noreferrer">Insee Base Sirene (new tab)</a> · <a href={provenance.licence} target="_blank" rel="noreferrer">Licence Ouverte 2.0 (new tab)</a>.</p>
        {entry.sources?.map(source=><p key={source.exactKey}><a href={source.url} target="_blank" rel="noreferrer">Open official selector {source.exactKey} (new tab)</a>
          {' · '}{source.locator} · SHA-256 <code>{source.sha256}</code>.</p>)}
      </>}
    </details>
  </div>;
}

export function OrganizationCandidateRoster({route}:{route:Route}){
  const mode=rosterMode(route);
  const {selected,observation,keyMatches,candidates,dossier}=rosterQuery(route);
  const historicalFirm=historicalFdaFirmEvidenceFor(selected);
  const routeKey=routeHref(route);
  const [listOpen,setListOpen]=useState(false);
  const [manual,setManual]=useState<{routeKey:string;open:boolean}|null>(null);
  const [filter,setFilter]=useState<Disposition|''>('');
  const heading=useRef<HTMLHeadingElement>(null);
  const explicitObservation=observation&&route.q.trim().toLowerCase()===observation.observationId.toLowerCase();
  const explicitDossier=dossier&&route.q.trim().toLowerCase()===dossier.id;
  const detail=selected?.candidateId??(explicitDossier?dossier.id:undefined)??(explicitObservation?observation?.observationId:undefined);
  const reveal=Boolean(selected||observation||dossier||keyMatches?.length);
  // An exact result defaults open on this render, not after an asynchronous native
  // toggle event. A manual choice applies only to the current visit, including on Back.
  const currentOverride=manual?.routeKey===routeKey?manual:undefined;
  if(manual&&!currentOverride)setManual(null);
  const open=reveal?(currentOverride?.open??true):listOpen;
  useEffect(()=>{
    if(detail&&open&&!document.activeElement?.closest('[role="search"]'))heading.current?.focus();
  },[detail,open]);
  if(mode==='none')return null;
  const link=(q:string)=>routeHref({...route,q,jurisdiction:'',record:''});
  const rows=filter?candidates.filter(row=>row.disposition===filter):candidates;
  const inspect=(row:Candidate)=>{
    const record=rosterObservation(row.observationRefs?.[0]??'');
    return <li key={row.candidateId}><a href={link(row.candidateId)}>{row.candidateId}</a>
      {' · '}{countries.of(row.inventoryCountry)} · {dispositions[row.disposition as Disposition]}
      {record&&' · '+record.nameAsFiled}
      {registryDossiersFor(row.candidateId).length>0&&' · Registry follow-up available'}</li>;
  };
  return <section className="ledger" aria-labelledby="org-roster-title">
    <p className="kicker">SUPPORTING EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="org-roster-title">Organization and facility discovery roster</h2>
    <p>{rosterScope.rows} discovery leads across {rosterScope.countries} inventory countries, not a count of legal entities or sites.</p>
    {mode==='entry'?<p><a href={link(route.q)}>View the discovery roster in all evidence jurisdictions</a>. Its inventory countries are not evidence jurisdictions.</p>:
      <details open={open}>
        <summary onClick={event=>{
          // Native Enter/Space synthesize click. Cancel the browser's independent
          // open mutation, leaving React as the only writer for this disclosure.
          event.preventDefault();
          if(reveal)setManual({routeKey,open:!open});
          else setListOpen(!open);
        }}>Review roster evidence and gaps</summary>
        <p>This optional view separates public administrative records from historical context and holds. No operating site, coordinate, parent, external partner, shipment or rate is established by these entries.</p>
        {selected||observation||dossier?
          <article aria-labelledby="org-roster-detail">
            <h3 id="org-roster-detail" ref={heading} tabIndex={-1}>{selected?selected.candidateId+' · '+dispositions[selected.disposition as Disposition]:dossier?'Reviewed registry dossier':'Reviewed administrative observation'}</h3>
            <a href={link('')} onClick={()=>setListOpen(true)}>Return to the discovery roster</a>
            {selected&&<>
              <p>Inventory country: {countries.of(selected.inventoryCountry)}. {(registryDossiersFor(selected.candidateId).length||historicalFirm)?'The disposition above is from the frozen roster review.':reason[selected.basis]}</p>
              {registryEvidenceNote(selected.candidateId)&&<p>{registryEvidenceNote(selected.candidateId)}</p>}
              {selected.nextCriterion&&!historicalFirm&&!registryDossiersFor(selected.candidateId).length&&<p><strong>Evidence still needed:</strong> {selected.nextCriterion}</p>}
              {selected.priorScopeRef&&<p><a href={selected.priorScopeRef} target="_blank" rel="noreferrer">Open previous scope or access receipt (new tab)</a></p>}
              {selected.issuerContextRef&&<p><a href={handoff+selected.issuerContextRef} target="_blank" rel="noreferrer">Open separate issuer context (new tab)</a></p>}
              {selected.separateIssuerContextProvenance&&<p><a href="#/organization?country=CA">Read separate Canada issuer statements</a> (not register evidence).</p>}
              {registryDossiersFor(selected.candidateId).map(entry=><div key={entry.id}>
                <p><a href={link(entry.id)}>{entry.openLabel}</a></p>
                <OrganizationRegistryDossier entry={entry} link={link}/>
              </div>)}
              {historicalFirm&&<HistoricalFdaFirmEvidence entry={historicalFirm}/>}
              {selected.observationRefs?.map(id=>{const entry=rosterObservation(id);return entry&&<ObservationFacts key={id} entry={entry}/>;})}
              {selected.administrativeContextRefs?.map(id=>{const entry=rosterObservation(id);return entry&&<div key={id}>
                <p><strong>Separate legal context only. No FEI-to-company join.</strong></p><ObservationFacts entry={entry}/>
              </div>;})}
            </>}
            {dossier&&<OrganizationRegistryDossier entry={dossier} link={link}/>}
            {observation&&<>
              {rosterCandidatesFor(observation.observationId).length?<p>Read associated discovery context: {rosterCandidatesFor(observation.observationId).map((row,i)=><span key={row.candidateId}>{i?', ':''}<a href={link(row.candidateId)}>{row.candidateId}</a></span>)}.</p>:
                <p>This observation has no exact roster link.</p>}
              <ObservationFacts entry={observation}/>
            </>}
          </article>:keyMatches?
          <section aria-labelledby="org-roster-key-matches">
            <h3 id="org-roster-key-matches">Separate records for this key</h3>
            <p>{keyMatches.length} reviewed observations share this key. They are not one establishment.</p>
            <ul>{keyMatches.map(o=><li key={o.observationId}><a href={link(o.observationId)}>
              {o.nameAsFiled} · {namespaces[o.recordKey.namespace]} {o.recordKey.value}
            </a></li>)}</ul>
            <a href={link('')} onClick={()=>setListOpen(true)}>Return to the discovery roster</a>
          </section>:
          <>
            <p>{Object.entries(dispositions).map(([key,label])=>
              `${rosterScope.counts[key as Disposition]} ${label.toLowerCase()}`).join(' · ')}.</p>
            <p>These disposition counts describe the frozen review. Separate registry follow-up does not change those counts.</p>
            <p>Search can match shown candidate IDs, inventory country codes, dispositions or selected source names/keys.</p>
            <label>Roster disposition <select value={filter} onChange={e=>setFilter(e.target.value as Disposition|'')}>
              <option value="">All dispositions</option>
              {Object.entries(dispositions).map(([id,label])=><option key={id} value={id}>{label}</option>)}
            </select></label>
            {rows.length?<ul aria-label="Roster candidates in view">{rows.map(inspect)}</ul>:
              <p>No reviewed roster candidates match these filters. This is not evidence of absence.</p>}
            {!route.q&&<details>
              <summary>Reviewed observations with no roster link</summary>
              <ul>{unlinkedRosterObservations.map(o=><li key={o.observationId}><a href={link(o.observationId)}>
                {o.nameAsFiled} · {o.recordKey.value}
              </a></li>)}</ul>
            </details>}
          </>}
      </details>}
  </section>;
}
