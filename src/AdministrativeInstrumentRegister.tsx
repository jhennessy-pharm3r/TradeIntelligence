import type {ReactNode} from 'react';
import {routeHref,type Route} from './model';
import {administrativeRegisterView,type AdministrativeInstrumentRegister as Register} from './administrative-instrument-register';
import './administrative-instrument-register.css';

export function AdministrativeInstrumentRegister({register,route,coverageNote}:{register:Register;route:Route;coverageNote?:ReactNode}){
  const view=administrativeRegisterView(register,route,route.jurisdiction);
  if(view.mode==='none')return null;
  const id='instrument-register-'+register.jurisdiction.toLowerCase();
  return <section className="ledger administrative-instrument-register" aria-labelledby={id+'-title'}>
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id={id+'-title'}>{register.title}</h2>
    <p>{view.mode==='entry'?'Browse a selected cohort of ordinary equipment records with exact register identity, dates and source evidence.':
      register.scopeNote+' These records can be exported from the supporting Products table. They do not count as published findings or appear in Evidence downloads.'}</p>
    <p><a href={routeHref({...route,jurisdiction:view.mode==='entry'?register.jurisdiction:'',record:''})}>
      {view.mode==='entry'?'View '+register.title:'Return to all evidence jurisdictions'}
    </a></p>
    {view.mode==='supporting'&&<>
      <dl>
        <dt>Source</dt><dd>{register.publisher}, {register.datasetTitle}</dd>
        <dt>Dataset report date</dt><dd><time dateTime={register.sourceReportDate}>{register.sourceReportDate}</time></dd>
        <dt>Original retrieved</dt><dd><time dateTime={register.retrievedOn}>{register.retrievedOn}</time> UTC</dd>
      </dl>
      <p>{register.limit}</p>
      {coverageNote}
      <section aria-labelledby={id+'-rows'}>
        <h3 id={id+'-rows'}>Reviewed ordinary instrument records</h3>
        {view.rows.length?view.rows.map(row=><details className="catalogue-reader" key={row.registerKey}>
          <summary>{row.labelAsFiled} · {row.registerKey}</summary>
          <dl>
            <dt>{register.identifierLabel}</dt><dd>Type {row.typeAsFiled} · {row.identifierAsFiled}</dd>
            <dt>{register.partyLabel}</dt><dd>{row.partyAsFiled}</dd>
            <dt>{register.dateLabel}</dt><dd><time dateTime={row.reportedDate}>{row.reportedDate}</time> ({register.dateNote})</dd>
            <dt>Original row location</dt><dd>{row.locator}</dd>
          </dl>
        </details>):<p className="empty">No reviewed instrument records match this search. That is not evidence of absence from the register.</p>}
      </section>
      <p>{register.attribution} <a href={register.licenceUrl} target="_blank" rel="noreferrer">{register.licenceLabel} (new tab)</a>.</p>
      <details>
        <summary>Audit register source fingerprints</summary>
        <ul>{register.sources.map(s=><li key={s.url}>
          <a href={s.url} target="_blank" rel="noreferrer">{s.label} (new tab)</a> · {s.locator}<br/>
          SHA-256: <code>{s.sha256}</code>
        </li>)}</ul>
        <a href={register.datasetUrl} target="_blank" rel="noreferrer">Read official dataset and rights information (new tab)</a>
      </details>
    </>}
  </section>;
}
