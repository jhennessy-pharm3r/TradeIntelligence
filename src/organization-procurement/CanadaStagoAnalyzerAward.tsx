import type {Route} from '../model';
import record from '../../lanes/g-j-canada-dnd-stago-analyzer-20261210/receipt.json';

const amount=(v:string)=>new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',currencyDisplay:'code'}).format(Number(v));
const names=new Set([record.procurementId,record.solicitationId,'Automated Coagulation Analyzer','Stago Canada Ltd.'].map(x=>x.toLowerCase()));
const src=(f:string)=>record.sources.find(s=>s.file===f)?.url;
const Source=({file,label}:{file:string;label:string})=><a href={src(file)} target="_blank" rel="noreferrer">{label}</a>;

export function CanadaStagoAnalyzerAward({route,href}:{route:Route;href:(target:Route)=>string}){
 if(route.record||route.page!=='organization'||(route.jurisdiction&&route.jurisdiction!=='CA'))return null;
 const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
 if(!q&&route.jurisdiction==='CA')return <section className="ledger" aria-label="Canadian procurement evidence">
   <h2>Canadian procurement evidence</h2>
   <p><a href={href({...route,q:record.procurementId})}>View the Stago Canada analyzer award</a></p>
 </section>;
 if(!names.has(q))return null;
 return <section className="ledger" aria-labelledby="canada-stago-analyzer-award-title">
  <p className="kicker">PUBLIC PROCUREMENT · SUPPORTING EVIDENCE</p>
  <h2 id="canada-stago-analyzer-award-title">Stago Canada: automated coagulation analyzer award</h2>
  <p><strong>One procurement:</strong> {record.procurementId} · awarded supplier: {record.vendor}. The buyer was {record.buyer}; {record.contractingOrganization} handled contracting.</p>
  <p><Source file="tender.html" label={'Tender '+record.solicitationId}/> requested {record.tender.requestedAnalyzers} analyzers. It does not confirm how many were ordered or delivered, which model was supplied, or whether any were installed.</p>
  <dl>
   <dt>CanadaBuys award date</dt><dd><time dateTime={record.canadaBuys.awardDate}>{record.canadaBuys.awardDate}</time></dd>
   <dt>National Defence contract date and start</dt><dd><time dateTime={record.nationalDefence.contractDate}>{record.nationalDefence.contractDate}</time></dd>
   <dt>CanadaBuys total including amendments</dt><dd>{amount(record.canadaBuys.totalCad)}</dd>
   <dt>National Defence grouped total</dt><dd>{amount(record.nationalDefence.groupedTotalCad)}</dd>
  </dl>
  <p>The sources use different date labels and differ by {amount(record.displayedTotalDifferenceCad)} on the total. Neither total confirms payment, and they should not be added together.</p>
  <details><summary>Review the original records and amounts</summary>
   <ul>{record.canadaBuys.versions.map(v=><li key={v.version}>
    <Source file={v.version+'.html'} label={'CanadaBuys version '+v.version}/> · {v.amountGrain==='base'?'base value':v.amountGrain==='amendmentDelta'?'amendment amount':'total including amendments'} {amount(v.displayedCad)}
    {v.amendmentDate&&<> · amendment dated <time dateTime={v.amendmentDate}>{v.amendmentDate}</time></>}.
   </li>)}
   <li><Source file="dnd.html" label="National Defence original disclosure"/> · original value {amount(record.nationalDefence.originalCad)}.</li>
   <li><Source file="group.html" label="Open Canada grouped vendor listing"/> · total {amount(record.nationalDefence.groupedTotalCad)}.</li></ul>
  </details>
  <p>This record is supporting evidence. It does not establish a shipment, a site, a current agreement or a Trading Partner.</p>
 </section>;
}
