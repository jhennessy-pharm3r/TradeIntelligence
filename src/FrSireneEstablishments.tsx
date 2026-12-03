import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {isAtlasSireneWitness,trackAtlasFrenchSource} from './atlas/atlas-location';
import {frenchSirenePointId} from './atlas/fr-ban-address-atlas';
import {AdministrativeInspectionEvidence} from './AdministrativeInspectionEvidence';
import {tavernyAdministrativeVisits} from './administrative-inspection-evidence';
import {FrLegalHistory} from './FrLegalHistory';
import {FrStatisticalGeocodes} from './FrStatisticalGeocodes';
import {routeHref,type Route} from './model';
import {frSireneEvidence,frSireneEvidenceMode,frRegisterTypeLabel,type FrSireneCapture} from './fr-sirene-establishments';

function Capture({source,label}:{source:FrSireneCapture;label?:string}){
  return <details>
    <summary>{label??'Audit source for '+source.queryKey}</summary>
    <dl>
      <dt>Original API locator</dt><dd><code>{source.sourceLocator}</code></dd>
      <dt>API SHA-256</dt><dd><code>{source.sha256}</code></dd>
      {source.capturedOnUtc&&<><dt>Original captures (UTC)</dt><dd>Two matching responses on <time dateTime={source.capturedOnUtc}>{source.capturedOnUtc}</time></dd></>}
      {source.bytes!==undefined&&<><dt>Original response size</dt><dd>{source.bytes.toLocaleString('en-US')} bytes</dd></>}
    </dl>
    <ul>
      <li><a href={source.url} target="_blank" rel="noreferrer">Open exact API endpoint (new tab)</a></li>
      {source.indexedAuditPage&&<li><a href={source.indexedAuditPage} target="_blank" rel="noreferrer">Open indexed Annuaire locator (new tab)</a></li>}
    </ul>
  </details>;
}

function ActivityCode({value}:{value:{naf2008:string;naf2025:string}}){
  return <><dt>NAF 2008 code</dt><dd>{value.naf2008}</dd>
    <dt>NAF 2025 code</dt><dd>{value.naf2025}</dd></>;
}

type ExactDrill={from:string;to:string;siret:string;landed:boolean};

export function FrSireneEstablishments({route}:{route:Route}){
  const mode=frSireneEvidenceMode(route);
  const view=frSireneEvidence(route);
  const fromAtlas=mode==='support'&&isAtlasSireneWitness(window.location.hash)&&
    view?.rows.length===1&&view.rows[0].row.siret==='30515140900136';
  const exactHeading=useRef<HTMLHeadingElement>(null);
  const drill=useRef<ExactDrill|null>(null);
  const drillLinks=useRef(new Map<string,HTMLAnchorElement>());
  const location=routeHref(route);
  const exact=!!view&&view.rows.length===1&&view.rows[0].row.siret===route.q.trim();
  const rememberDrill=(event:MouseEvent<HTMLAnchorElement>,to:string,siret:string)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    drill.current={from:location,to,siret,landed:false};
  };
  useLayoutEffect(()=>{
    const transition=drill.current;
    if(!transition)return;
    if(location===transition.to&&exact){
      exactHeading.current?.focus();
      transition.landed=true;
    }else if(location===transition.from){
      if(transition.landed){
        drillLinks.current.get(transition.siret)?.focus();
        transition.landed=false;
      }
    }else drill.current=null;
  },[location,exact]);
  useLayoutEffect(()=>{
    if(!fromAtlas)return;
    const track=trackAtlasFrenchSource(frenchSirenePointId);
    const raf=requestAnimationFrame(()=>exactHeading.current?.focus());
    return ()=>{cancelAnimationFrame(raf);track?.();};
  },[fromAtlas]);
  if(mode==='none')return null;
  return <section className="ledger" aria-labelledby="fr-sirene-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="fr-sirene-title">French Sirene register evidence</h2>
    {mode==='entry'?<p>See selected French establishment entries and separately identified legal-unit histories. This is not a site inventory.</p>:
      <p>The jurisdiction is France. Search here is a literal match on selected registry fields. These records do not enter published findings, totals or exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:mode==='entry'?'FR':'',record:''})}>
      {mode==='entry'?'View French Sirene evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {mode==='support'&&<><FrLegalHistory route={route}/>
      <AdministrativeInspectionEvidence route={route} source={tavernyAdministrativeVisits}/>
      <FrStatisticalGeocodes route={route}/>
    </>}
    {mode==='support'&&view&&<section className="catalogue-reader" aria-labelledby="fr-sirene-snapshot">
      <h3 id="fr-sirene-snapshot">Register snapshot: {view.totals.total} establishment records</h3>
      <p><strong>{view.totals.open} administratively open · {view.totals.closed} administratively closed</strong> for SIREN {view.legalUnit.siren}.
        Captured <time dateTime={view.totals.asOf}>{view.totals.asOf}</time> UTC. These are register records for one legal unit, not a count of physical sites or subsidiaries.</p>
      <p>For administrative evidence only, not commercial prospecting or solicitation. Not included in published findings or exports.</p>
      <details>
        <summary>Register snapshot dates and attribution</summary>
        <dl>
          <dt>DINUM index field (legal-unit result)</dt><dd><code>{view.totals.legalUnitSourceFields.date_mise_a_jour}</code></dd>
          <dt>Insee legal-unit update field</dt><dd><code>{view.totals.legalUnitSourceFields.date_mise_a_jour_insee}</code></dd>
          <dt>RNE legal-unit update field</dt><dd><code>{view.totals.legalUnitSourceFields.date_mise_a_jour_rne}</code></dd>
        </dl>
        <p>These are separate source fields as supplied without timezone offsets. None dates an establishment update; the exact matched establishment records did not give update timestamps.</p>
        <p>The legal unit has an opposition to commercial prospecting recorded in RNE. <a href={view.totals.apiAccessTerms} target="_blank" rel="noreferrer">DINUM API access information (new tab)</a>.</p>
        <Capture source={view.totals.source}/>
      </details>
    </section>}
    {mode==='support'&&(!view?<p>The reviewed French register evidence is unavailable.</p>:
      view.rows.length===0?<p className="empty">No selected Sirene records match this search in the separate establishment cohort. This does not establish absence from the register.</p>:
      <>
        <p>A SIRET identifies a registry establishment; its first nine digits are the SIREN of the legal unit. Register municipalities, statuses and dates establish neither physical sites nor the start or end of their operations. Common municipality does not resolve co-location or separate facilities. A registered seat is a registry designation, not evidence of physical presence, relocation or when operations began. No company ownership, current activity, trade, partner or FDA FEI match is established.</p>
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
          <p>Showing {view.rows.length} of {view.totals.total} registry entries.</p>
          {view.rows.map(({row,source,snapshot})=>{
            const target=routeHref({...route,q:row.siret});
            return <article className="catalogue-reader" key={row.siret} aria-labelledby={'siret-'+row.siret}>
            <h4 id={'siret-'+row.siret} ref={exact?exactHeading:undefined} tabIndex={exact?-1:undefined}>SIRET {row.siret}</h4>
            {!exact&&<p><a href={target} onClick={e=>rememberDrill(e,target,row.siret)} ref={el=>{
              if(el)drillLinks.current.set(row.siret,el);
              else drillLinks.current.delete(row.siret);
            }}>View only SIRET {row.siret}</a></p>}
            <dl>
              <dt>NIC</dt><dd>{row.nic}</dd>
              <dt>Register entry type</dt><dd>{frRegisterTypeLabel(row.registryType)}</dd>
              <dt>Registered municipality</dt><dd>{row.registryMunicipalityLabel}</dd>
              <dt>Registry creation date</dt><dd><time dateTime={row.registryCreationDate}>{row.registryCreationDate}</time></dd>
              <dt>Administrative state at capture</dt><dd>{snapshot.state==='A'?'Administratively open (A)':'Administratively closed (F)'}</dd>
              <dt>Registry closure date</dt><dd>{snapshot.closureDate?
                <time dateTime={snapshot.closureDate}>{snapshot.closureDate}</time>:'Not supplied'}</dd>
              {row.activityCode&&<ActivityCode value={row.activityCode}/>}
            </dl>
            <Capture source={source}/>
            {source!==snapshot.source&&<Capture source={snapshot.source} label={'Audit administrative state and dates for '+row.siret}/>}
          </article>;})}
        </section>
        <p>{view.sources.source}, published by {view.sources.publisher}, reports Sirene data from {view.sources.registryProducer}. <a href={view.sources.sireneDataset} target="_blank" rel="noreferrer">{view.sources.sireneDataLicence} (new tab)</a>. Only selected registry facts are displayed, not the response bodies or directory pages.</p>
        <p>For the legal unit and the three earlier establishment entries, exact original API bytes were hashed on two matching captures beginning {view.sources.downloadStartedUtc.map((date,i)=><span key={date}>{i?' and ':''}<time dateTime={date}>{date}</time></span>)}. The additional entry audits give their own original capture date and digest. Annuaire directory pages were checked in the official index only; their HTML was not captured or hashed.</p>
      </>)}
  </section>;
}
