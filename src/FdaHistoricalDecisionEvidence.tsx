import {FdaHistoricalAnalyzerDecision,isFdaHistoricalAnalyzerKey} from './FdaDdiAnalyzerLineage';
import {FdaDdiHistoricalApplicant,FdaDdiRecallsFromDecision,fdaDdiHistoricalKey} from './FdaDdiClearanceLinks';
import legacy from '../lanes/d-i-fda-legacy-analyzer-reader/runtime.json';
import {RecoveredFdaApplications} from './RecoveredFdaApplications';
import {Fda510kTerminology} from './Fda510kTerminology';
import {routeHref,type Route} from './model';
import {fdaHistoricalEvidence,fdaHistoricalMode,fdaHasVerifiedIndividualArchivePages,fdaVerifiedIndividualPage,type HistoricalDecision} from './fda-historical-decisions';

const Dated=({date}:{date:string})=><time dateTime={date}>{date}</time>;

function Decision({row,exactKey}:{row:HistoricalDecision;exactKey:string}){
  const source=fdaVerifiedIndividualPage(row);
  return <article className="catalogue-reader" aria-labelledby={'historical-'+row.kNumber}>
    <h4 tabIndex={-1} id={'historical-'+row.kNumber}>{row.kNumber}</h4>
    <dl>
      <dt>Device name as filed</dt><dd>{row.deviceNameAsFiled}</dd>
      <dt>Applicant as filed</dt><dd>{row.applicantAsFiled}</dd>
      <dt>Decision date</dt><dd><Dated date={row.decisionDate}/></dd>
      <dt>FDA decision</dt><dd>Substantially Equivalent ({row.decisionCode})</dd>
      <dt>Submission type</dt><dd>{row.submissionType}</dd>
      <dt>FDA product code</dt><dd>{row.productCode}</dd>
      <dt>Archive locator</dt><dd>Logical record {row.archiveRecordNumber} (header is record 1).</dd>
    </dl>
    {exactKey===row.kNumber&&<FdaDdiRecallsFromDecision decision={row.kNumber}/>}
    {source&&<details><summary>Audit original FDA page for {row.kNumber}</summary>
      <dl><dt>Individual FDA page SHA-256</dt><dd><code>{source.sha256}</code></dd></dl>
      <p><a href={source.url} target="_blank" rel="noreferrer">Open exact FDA record for {row.kNumber} (new tab)</a></p>
    </details>}
  </article>;
}

function LegacyAnalyzerReferences({row}:{row:(typeof legacy)[number]}){
  const region='historical-legacy-reference-'+row.id;
  return <section className="ledger" aria-labelledby={region}>
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id={region} tabIndex={-1}>Historical FDA decision {row.id}</h2>
    <dl>
      <dt>Device name as filed</dt><dd>{row.device}</dd>
      <dt>Applicant as filed</dt><dd>{row.applicant}</dd>
      <dt>FDA decision date</dt><dd><Dated date={row.decisionDate}/></dd>
    </dl>
    <p><a href={row.decisionUrl} target="_blank" rel="noreferrer">Open FDA decision {row.id}</a> · <a href={row.summaryUrl} target="_blank" rel="noreferrer">Open the filed summary, page {row.physicalPage}</a></p>
    <h3>Analyzers named in the filed summary</h3>
    <ul>{row.analyzers.map(a=><li key={a.id}><a href={a.decisionUrl} target="_blank" rel="noreferrer">{a.id}: {a.label}</a></li>)}</ul>
    <p>These are separate historical FDA decisions. The filing does not establish current compatibility, a catalogue reference, availability, or a shipment.</p>
  </section>;
}

export function FdaHistoricalDecisionEvidence({route}:{route:Route}){
  const mode=fdaHistoricalMode(route);
  if(mode==='none')return null;
  const exactKey=route.q.trim().toUpperCase();
  if(mode==='support'&&exactKey===fdaDdiHistoricalKey)return <FdaDdiHistoricalApplicant/>;
  if(mode==='support'&&isFdaHistoricalAnalyzerKey(exactKey))return <FdaHistoricalAnalyzerDecision id={exactKey}/>;
  const exactLegacy=legacy.find(x=>x.id===exactKey);
  if(exactLegacy)return <LegacyAnalyzerReferences row={exactLegacy}/>;
  const view=fdaHistoricalEvidence(route);
  const paired=view?.rows.filter(r=>r.source!==null)??[];
  const archived=view?.rows.filter(r=>r.source===null)??[];
  return <><section className="ledger" aria-labelledby="fda-historical-decisions">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="fda-historical-decisions">{mode==='entry'?'Historical U.S. FDA decisions':'Selected historical FDA 510(k) decisions'}</h2>
    {mode==='entry'?<p>View selected historical 510(k) decisions and a separate De Novo decision. The two pathways are not combined.</p>:
      <p>Search matches selected FDA fields as written, including key, date and product code. This evidence is separate from published findings, totals and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:mode==='entry'?'US':'',record:''})}>
      {mode==='entry'?'View U.S. FDA decision evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {mode==='support'&&(!view?<p>The reviewed historical decision evidence is unavailable.</p>:<>
      <p role="status">{view.rows.length} selected {view.rows.length===1?'decision':'decisions'} in view</p>
      {view.rows.length===0?<p className="empty">No selected FDA 510(k) decisions match this search. This does not establish absence from FDA records.</p>:<>
        <p>Each exact key is one dated 510(k) decision as reported by the {view.publisher}, not a current legal or commercial status. Product code does not identify a catalogue product, REF, DI, site, partner or shipment.</p>
        <section className="catalogue-reader" aria-labelledby="historical-bulk-source">
          <h3 id="historical-bulk-source">Shared FDA archive</h3>
          <details><summary>Audit the shared FDA archive</summary>
            <dl>
              <dt>Archive member</dt><dd><code>{view.archive.member}</code></dd>
              <dt>Archive member date</dt><dd><Dated date={view.archive.memberDate}/> (not a decision date).</dd>
              <dt>Original bytes captured</dt><dd><Dated date={view.capturedOn}/></dd>
              <dt>FDA archive SHA-256</dt><dd><code>{view.archive.sha256}</code></dd>
            </dl>
            <p>The FDA may update the bulk archive. This fingerprint is for the capture above.</p>
            <p><a href={view.archive.url} target="_blank" rel="noreferrer">Open FDA bulk archive (new tab)</a></p>
          </details>
        </section>
        <Fda510kTerminology/>
        {paired.length>0&&<section aria-labelledby="historical-paired-title">
          <h3 id="historical-paired-title">FDA archive and individual FDA pages</h3>
          <p>The three reviewed GGN records have two forms of the same decisions from one publisher.</p>
          {paired.map(row=><Decision key={row.kNumber} row={row} exactKey={exactKey}/>)}
        </section>}
        {archived.length>0&&<section aria-labelledby="historical-archive-only-title">
          <h3 id="historical-archive-only-title">{fdaHasVerifiedIndividualArchivePages?'FDA archive with exact decision links':'FDA archive only'}</h3>
          <p>{fdaHasVerifiedIndividualArchivePages?'These records were already in the shared archive. Each now links to the FDA’s individual decision page. Both refer to the same historical decision.':'Links to individual pages are unavailable. Use the shared archive and the record locator shown for each decision.'}</p>
          {archived.map(row=><Decision key={row.kNumber} row={row} exactKey={exactKey}/>)}
        </section>}
      </>}
    </>)}
  </section><RecoveredFdaApplications route={route}/></>;
}
