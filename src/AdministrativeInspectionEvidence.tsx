import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {routeHref,type Route} from './model';
import {selectAdministrativeVisits,type AdministrativeVisits} from './administrative-inspection-evidence';
import './administrative-inspection-evidence.css';

type Transition={from:string;to:string;landed:boolean};
function VisitDate({value}:{value:string|null}){
  return value?<time dateTime={value}>{value}</time>:<>Not established from this source</>;
}

export function AdministrativeInspectionEvidence({route,source}:{route:Route;source:AdministrativeVisits}){
  const view=selectAdministrativeVisits(route,source);
  const location=routeHref(route);
  const result=useRef<HTMLElement>(null);
  const opener=useRef<HTMLAnchorElement>(null);
  const pending=useRef<Transition|null>(null);
  useLayoutEffect(()=>{
    const transition=pending.current;
    if(!transition)return;
    if(location===transition.to&&result.current){
      result.current.focus();
      transition.landed=true;
    }else if(location===transition.from){
      if(transition.landed){
        opener.current?.focus();
        transition.landed=false;
      }
    }else pending.current=null;
  },[location]);
  if(!view)return null;
  const titleId='administrative-inspection-'+source.siretAsDisplayed;
  const remember=(event:MouseEvent<HTMLAnchorElement>,target:string)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    pending.current={from:location,to:target,landed:false};
  };
  if(view.mode==='entry'){
    const target=routeHref(view.target);
    return <section className="catalogue-reader administrative-inspection" aria-labelledby={titleId}>
      <h3 id={titleId}>French administrative inspection evidence</h3>
      <p>See two visits and their original report dates for one exact French establishment, separate from the Sirene registry entries below.</p>
      <a ref={opener} href={target} onClick={e=>remember(e,target)}>View inspection visits for SIRET {source.siretAsDisplayed}</a>
    </section>;
  }
  return <section className="catalogue-reader administrative-inspection" aria-labelledby={titleId} tabIndex={-1} ref={result}>
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h3 id={titleId}>French administrative inspection evidence</h3>
    <p><strong>{source.firmAsDisplayed}, {source.municipality}, France</strong>. Exact establishment keys as displayed by Géorisques. This separate administrative record is not attached to another registry establishment or FDA record.</p>
    <dl>
      <dt>Numéro d’établissement (Géorisques establishment number)</dt><dd>{source.georisquesEstablishmentNumber}</dd>
      <dt>SIRET</dt><dd>{source.siretAsDisplayed}</dd>
      <dt>Identity source location</dt><dd>{source.establishmentLocator}</dd>
      <dt>Visit source location</dt><dd>{source.visitLocator}</dd>
      <dt>Publisher record update date</dt><dd><VisitDate value={source.publisherRecordUpdateDate}/></dd>
    </dl>
    <h4>Two inspection visits and report dates</h4>
    <ul className="administrative-inspection-visits" aria-label="Inspection visit dates">
      {source.visitsAsListed.map(({visitDate,dateKind,report})=><li key={visitDate}>
        <strong><VisitDate value={visitDate}/></strong> · {dateKind}
        <dl>
          <dt>Report date printed on cover</dt><dd><VisitDate value={report.reportDateAsPrinted}/></dd>
          <dt>Report reference</dt><dd>{report.publisherReferenceAsPrinted}</dd>
          <dt>Attachment label date, not a publication date</dt><dd>{report.datePrefixOnAttachmentLabel}</dd>
          <dt>Report publication date</dt><dd><VisitDate value={report.publicPostingDate}/></dd>
        </dl>
        <details>
          <summary>Where these dates are recorded</summary>
          <p>{report.coverLocator}. In the Géorisques register: {report.publisherIndexLocator}.</p>
        </details>
      </li>)}
    </ul>
    <p>The cover dates and attachment labels are separate from the visit dates. This is not a complete inspection history and does not assess current activity, permits, compliance, hazards or the location of an operating site. This evidence does not enter published counts or exports.</p>
    <p><strong>Reports:</strong> {source.reportSource.authority}. Retrieved <VisitDate value={source.reportSource.retrievedUtcDate}/> UTC; the publisher update date is unknown.</p>
    <p><strong>Source:</strong> {source.source.publisher}. Retrieved <VisitDate value={source.retrievedOnUtc}/> UTC; retrieval is not a publisher update. Reuse: <a href={source.source.licenceUrl} target="_blank" rel="noreferrer">{source.source.licence} (new tab)</a>.</p>
    <details>
      <summary>Audit the original Géorisques record</summary>
      <p>The original HTML captures differ in bytes but agree on the identifiers and visit dates.</p>
      <ul aria-label="Original detail checks">
        {source.source.originalDigests.map(({capture,digest})=><li key={capture}>{capture==='author'?'Primary capture':'Independent capture'} SHA-256: <code>{digest}</code></li>)}
      </ul>
      <a href={source.source.url} target="_blank" rel="noreferrer">Open the original Géorisques establishment record (new tab)</a>
    </details>
    <p><a href={routeHref({...route,q:''})}>Return to all French supporting evidence</a></p>
  </section>;
}
