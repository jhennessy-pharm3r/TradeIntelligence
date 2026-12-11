import olderFilings from '../lanes/d-i-fda-legacy-analyzer-reader/runtime.json';
import kitApplicant from '../lanes/j-i-ddi-510k-recall-lineage-reader/runtime.json';
import kit from '../lanes/d-i-legacy-ddi-kit-analyzers-reader/runtime.json';
import {routeHref} from './model';

const exactUSProduct=(q:string)=>routeHref({page:'products',q,jurisdiction:'US',record:''});
const analyzerHeading=(id:string)=>'historical-sta-analyzer-'+id;
const checkedAnalyzers=new Map(olderFilings.flatMap(row=>row.analyzers).map(row=>[row.id,row]));

export function FdaDdiKitAnalyzerLinks(){
  return <section className="catalogue-reader" aria-labelledby="historical-ddi-kit-analyzers">
    <h3 id="historical-ddi-kit-analyzers">Analyzers named in the 1997 test kit filing</h3>
    <ul>{kit.analyzers.map(row=><li key={row.id}><a
      data-finding-opener={'dds:kit:'+row.id} data-finding-destination={analyzerHeading(row.id)} href={exactUSProduct(row.id)}>
      {row.nameInKitFiling} ({row.id})
    </a></li>)}</ul>
    <p><a href={kit.filedSource} target="_blank" rel="noreferrer">Open the original filing, page {kit.physicalPdfPage}</a>. The filing shows the analyzers named at the time, not whether the test kit can be used with other models today.</p>
  </section>;
}

export function FdaHistoricalAnalyzerDecision({id}:{id:string}){
  const exact=kit.analyzers.find(row=>row.id===id);
  const source=checkedAnalyzers.get(id);
  if(!exact||!source)return null;
  const filings=olderFilings.filter(row=>row.analyzers.some(a=>a.id===id)).map(row=>({
    id:row.id, label:row.device, heading:'historical-legacy-reference-'+row.id, date:row.decisionDate,
  }));
  if(kitApplicant.historicalDecision.id===kit.kitDecision)filings.push({
    id:kit.kitDecision, label:kitApplicant.historicalDecision.deviceAsFiled, heading:'historical-'+kit.kitDecision,
    date:kitApplicant.historicalDecision.date,
  });
  return <section className="ledger" aria-labelledby={analyzerHeading(id)}>
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id={analyzerHeading(id)} tabIndex={-1}>Historical FDA analyzer decision {id}</h2>
    <dl>
      <dt>Device name as filed</dt><dd>{source.label}</dd>
      <dt>FDA decision date</dt><dd><time dateTime={exact.decisionDate}>{exact.decisionDate}</time></dd>
    </dl>
    <p><a href={source.decisionUrl} target="_blank" rel="noreferrer">Open exact FDA analyzer decision {id}</a></p>
    <h3>Historical filings that name this analyzer</h3>
    <ul aria-label={'Historical filings that name '+id}>{filings.map(filing=><li key={filing.id}>
      <a data-finding-opener={'dds:analyzer:'+id+':'+filing.id} data-finding-destination={filing.heading} href={exactUSProduct(filing.id)}>
        {filing.id}: {filing.label}
      </a> · <time dateTime={filing.date}>{filing.date}</time>
    </li>)}</ul>
    <p>These historical references do not prove current compatibility, installation, or availability.</p>
  </section>;
}
export function isFdaHistoricalAnalyzerKey(key:string){return kit.analyzers.some(row=>row.id===key)&&checkedAnalyzers.has(key);}
