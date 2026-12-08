import {useEffect,useLayoutEffect,useRef,type MouseEvent,type RefObject} from 'react';
import {routeHref,type Route} from './model';
import {EsColmanLineage} from './EsColmanLineage';
import {selectMadridColman} from './es-colman-lineage';
import {esBorme2016Evidence,esBormeAppointmentEvidence,esBormeEvidence,esBormeMode,esBormeNoticeQuery} from './es-borme-registered-office';

type NoticeDrill={sheetRoute:string;noticeRoute:string;noticeNumber:string;visitedNotice:boolean};
type RememberNotice=(event:MouseEvent<HTMLAnchorElement>,href:string,query:string,noticeNumber:string,direction:'drill'|'return')=>void;
const inSearch=()=>Boolean(document.activeElement?.closest('[role="search"]'));
const DateText=({date}:{date:string})=><time dateTime={date}>{date}</time>;

export function EsBormeRegisteredOffice({route,onNoticeNavigate}:{route:Route;onNoticeNavigate:(query:string)=>void}){
  const mode=esBormeMode(route);
  const entry=mode==='entry';
  const view=esBormeEvidence(route);
  const appointments=esBormeAppointmentEvidence(route);
  const corporateHistory=esBorme2016Evidence(route);
  const madridHistory=selectMadridColman(route);
  const currentRoute=routeHref(route);
  const exactNumber=appointments?.exactNotice?appointments.notices[0].noticeNumber:undefined;
  const sheetView=appointments?.key==='full-sheet';
  const drill=useRef<NoticeDrill|null>(null);
  const disclosure=useRef<HTMLDetailsElement>(null);
  const noticeLinks=useRef(new Map<string,HTMLAnchorElement>());
  const remember:RememberNotice=(event,href,query,noticeNumber,direction)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    drill.current=direction==='drill'
      ?{sheetRoute:currentRoute,noticeRoute:href,noticeNumber,visitedNotice:false}
      :{sheetRoute:href,noticeRoute:currentRoute,noticeNumber,visitedNotice:true};
    // Use the app's existing synchronous route commit for these deliberate links. A native
    // hashchange arriving after the next Search edit could otherwise replace that draft.
    event.preventDefault();
    onNoticeNavigate(query);
  };
  useLayoutEffect(()=>{
    const remembered=drill.current;
    if(!remembered)return;
    if(currentRoute===remembered.noticeRoute&&exactNumber===remembered.noticeNumber){
      remembered.visitedNotice=true;
    }else if(currentRoute===remembered.sheetRoute&&sheetView&&remembered.visitedNotice&&!inSearch()){
      if(disclosure.current)disclosure.current.open=true;
      noticeLinks.current.get(remembered.noticeNumber)?.focus();
      remembered.visitedNotice=false;
    }else{
      drill.current=null;
    }
  },[currentRoute,exactNumber,sheetView]);
  if(mode==='none')return null;
  return <section className="ledger" aria-labelledby="es-borme-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="es-borme-title">Spain historical registered-office evidence</h2>
    {entry?<p>Read the historical Barcelona registry correction and the separate Madrid and Barcelona corporate notices.</p>:
      <p>Search matches selected displayed registry fields literally. This source is separate from published findings, totals, maps and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:entry?'ES':'',record:''})}>
      {entry?'View Spain registered-office evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&!view&&!appointments&&!corporateHistory.length&&!madridHistory.length&&<p className="empty">No selected Spanish registry evidence matches this search. This does not establish that other records are absent.</p>}
    {!entry&&view&&<article className="catalogue-reader" aria-labelledby="es-borme-company">
        <h3 id="es-borme-company">{view.historicalObservation.legalNameAsFiled}</h3>
        <dl>
          <dt>Registry</dt><dd>{view.historicalObservation.registry}, Spain</dd>
          <dt>Registry sheet as filed</dt><dd>{view.historicalObservation.registrySheetAsFiled}</dd>
          <dt>Historical registered office as corrected</dt><dd>{view.historicalObservation.historicalRegisteredOfficeAsCorrected}</dd>
        </dl>
        <p>Notice {view.notices[1].noticeNumber} explicitly corrects notice {view.historicalObservation.correctionOf.noticeNumber} (I/A {view.historicalObservation.correctionOf.entryNumber}). This is one historical correction, not a second move.</p>
        {view.notices.map(n=>{
          const label=n.documentRole==='original_office_entry'?'Original registered-office notice':'Correction notice';
          return <section key={n.cve} aria-labelledby={'es-borme-'+n.noticeNumber}>
            <h4 id={'es-borme-'+n.noticeNumber}>{label} {n.noticeNumber}</h4>
            <dl>
              <dt>Recorded date as filed</dt><dd><DateText date={n.recordedOn}/></dd>
              <dt>Gazette publication</dt><dd><DateText date={n.publishedOn}/></dd>
              <dt>Gazette locator</dt><dd>{n.cve}, issue {n.issueNumber}, printed page {n.printedPage}, PDF page {n.physicalPage}, I/A {n.entryNumber}.</dd>
            </dl>
            <details>
              <summary>Audit notice {n.noticeNumber}</summary>
              <dl>
                <dt>Publisher</dt><dd>{view.publisher}</dd>
                <dt>Original checked on (UTC)</dt><dd><DateText date={view.capturedOnUtc}/></dd>
                <dt>Original bytes</dt><dd>{n.bytes.toLocaleString('en-US')}; SHA-256 <code>{n.sha256}</code></dd>
              </dl>
              <p><a href={n.url+'#page='+n.physicalPage} target="_blank" rel="noreferrer">Open official gazette notice {n.noticeNumber} (new tab)</a></p>
            </details>
          </section>;
        })}
        <p>The recorded and publication dates are not dates of legal effect. This does not establish a current address, a physical or operating site, current legal status, ownership, a trading partner or trade activity.</p>
        <p>Adapted facts, not an official gazette reproduction. <a href={view.publisherHomepage} target="_blank" rel="noreferrer">{view.attribution}</a>.</p>
      </article>}
    {!!corporateHistory.length&&<section className="catalogue-reader" aria-labelledby="es-borme-2016-title">
      <h3 id="es-borme-2016-title">2016 shareholder and registered-office notices</h3>
      <p>Same Barcelona registry sheet H B 414823. The shareholder filing, later office filing, and earlier office correction are different records.</p>
      {corporateHistory.map(n=><section key={n.number} aria-labelledby={'es-2016-'+n.number}>
        <h4 id={'es-2016-'+n.number}>{n.kind==='shareholder'?'Sole shareholder declaration':'Later registered-office filing'}: notice {n.number}</h4>
        {n.kind==='shareholder'?<p>The notice declares <strong>{n.target}</strong> as the new sole shareholder. It does not give an acquisition closing date, an outgoing holder, or a current ownership confirmation.</p>
          :<p>The notice gives the registered office as <strong>{n.target}</strong>. It does not confirm occupancy, an operating facility, or the current address.</p>}
        <p>Recorded <DateText date={n.recorded}/> · published <DateText date={n.published}/> · issue {n.issue}, PDF page {n.page}, registry entry I/A {n.entry}.</p>
        <details><summary>Audit notice {n.number}</summary><p><a href={n.link} target="_blank" rel="noreferrer">Open official gazette notice {n.number} (new tab)</a></p></details>
      </section>)}
      <p>Historical registry facts, not evidence of an importer, shipment, product, or authorization. Adapted facts, not an official gazette reproduction. <a href="https://www.boe.es" target="_blank" rel="noreferrer">Basado en datos de la Agencia Estatal Boletín Oficial del Estado</a>.</p>
    </section>}
    {!entry&&<EsColmanLineage route={route}/>}
    {appointments&&<EsBormeAppointments key={appointments.key} view={appointments} route={route}
      disclosure={disclosure} noticeLinks={noticeLinks} remember={remember}/>}
  </section>;
}

function EsBormeAppointments({view,route,disclosure,noticeLinks,remember}:{
  view:NonNullable<ReturnType<typeof esBormeAppointmentEvidence>>;
  route:Route;
  disclosure:RefObject<HTMLDetailsElement|null>;
  noticeLinks:RefObject<Map<string,HTMLAnchorElement>>;
  remember:RememberNotice;
}){
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(view.exactNotice&&!inSearch())heading.current?.focus();
  },[view.exactNotice]);
  const byQuery=(q:string)=>routeHref({...route,q,record:''});
  const returnHref=byQuery(view.sheet);
  return <details className="catalogue-reader" open={view.exactNotice} ref={disclosure}>
    <summary>Review separate corporate appointment notices</summary>
    <section aria-labelledby="es-borme-appointment-heading">
      <h3 id="es-borme-appointment-heading" ref={heading} tabIndex={-1}>Spanish corporate notices, not office records</h3>
      <p>{view.company} · {view.registry} · sheet {view.sheet}. These selected notices are separate from the historical office correction and do not cover the full register history.</p>
      {view.exactNotice&&<p><a href={returnHref} onClick={event=>remember(event,returnHref,view.sheet,view.notices[0].noticeNumber,'return')}>
        Return to the selected notices for sheet {view.sheet}</a></p>}
      {view.notices.map(n=>{
        const query=esBormeNoticeQuery(n.noticeNumber);
        const href=byQuery(query);
        return <section key={n.noticeNumber} aria-labelledby={`es-borme-appointment-${n.noticeNumber}`}>
        <h4 id={`es-borme-appointment-${n.noticeNumber}`}>Gazette notice {n.noticeNumber}</h4>
        <dl>
          <dt>Notice class as filed</dt><dd>{n.eventClassAsFiled} (appointments)</dd>
          <dt>Recorded date as filed</dt><dd><DateText date={n.recordedOn}/></dd>
          <dt>Gazette publication</dt><dd><DateText date={n.publishedOn}/></dd>
          <dt>Gazette locator</dt><dd>{n.cve}, issue {n.issue}, printed page {n.printedPage}, PDF page {n.pdfPage}, I/A {n.registerEntryNumber}.</dd>
        </dl>
        {!view.exactNotice&&<p><a href={href} onClick={event=>remember(event,href,query,n.noticeNumber,'drill')} ref={link=>{
          if(link)noticeLinks.current.set(n.noticeNumber,link);
          else noticeLinks.current.delete(n.noticeNumber);
        }}>View only notice {n.noticeNumber}</a></p>}
      </section>;})}
      <p>These notices document the published notice class and dates, not an officer’s identity or tenure. They do not show legal-effect dates, office moves, locations, operations, ownership, group links, or trade.</p>
      <p>Source: {view.publisher}. Originals checked on <DateText date={view.capturedOnUtc}/> (UTC). A separate last-update date was not verified. Adapted facts only; no original documents reproduced.</p>
      <p><a href={view.publisherHomepage} target="_blank" rel="noreferrer">{view.attribution}</a>{' · '}
        <a href={view.reuseTermsUrl} target="_blank" rel="noreferrer">Read AEBOE reuse terms (new tab)</a>.</p>
    </section>
  </details>;
}
