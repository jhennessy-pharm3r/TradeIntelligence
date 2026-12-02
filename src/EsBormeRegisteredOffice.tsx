import {routeHref,type Route} from './model';
import {esBormeEvidence,esBormeMode} from './es-borme-registered-office';

const DateText=({date}:{date:string})=><time dateTime={date}>{date}</time>;

export function EsBormeRegisteredOffice({route}:{route:Route}){
  const mode=esBormeMode(route);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const view=esBormeEvidence(route);
  return <section className="ledger" aria-labelledby="es-borme-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="es-borme-title">Spain historical registered-office evidence</h2>
    {entry?<p>Read one historical Barcelona registry correction, as recorded and published.</p>:
      <p>Search matches selected displayed registry fields literally. This source is separate from published findings, totals, maps and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:entry?'ES':'',record:''})}>
      {entry?'View Spain registered-office evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&(!view?<p className="empty">No selected Spanish registry evidence matches this search. This does not establish that other records are absent.</p>:
      <article className="catalogue-reader" aria-labelledby="es-borme-company">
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
      </article>)}
  </section>;
}
