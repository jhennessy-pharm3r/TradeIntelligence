import lineage from '../lanes/j-i-ddi-510k-recall-lineage-reader/runtime.json';
import {routeHref} from './model';
import {FdaDdiKitAnalyzerLinks} from './FdaDdiAnalyzerLineage';

const decisionsByRecall: Readonly<Record<string,readonly string[]>>=lineage.recallDecisionKeys;
const labelRecords=lineage.labelDecisionKeys;
const headingFor=(recall:string)=>recall==='Z-1585-2026'?'later-ddi-fda-title':'us-historical-'+recall;
const exactUSProduct=(q:string)=>routeHref({page:'products',q,jurisdiction:'US',record:''});

export function FdaDdiDecisionsInRecall({recall}:{recall:string}){
 const ids=decisionsByRecall[recall];
 if(!ids)return null;
 return <div role="group" aria-label={'FDA decisions cited in '+recall}>
  <p>FDA 510(k) decisions cited on this recall record:</p>
  <ul>{ids.map(id=><li key={id}><a data-finding-opener={'ddi:fda:'+recall+':'+id} data-finding-destination={'historical-'+id} href={exactUSProduct(id)}>FDA decision {id}</a></li>)}</ul>
  <p>These citations apply to the record as a whole. They do not assign an FDA decision to a specific lot.</p>
 </div>;
}

export function FdaDdiRecallsFromDecision({decision}:{decision:string}){
 if(!labelRecords.includes(decision))return null;
 const ids=Object.keys(decisionsByRecall).filter(id=>decisionsByRecall[id].includes(decision));
 return <div role="group" aria-label={'Exact recall references for '+decision}>
  <p>The <a href={'https://accessgudid.nlm.nih.gov/devices/'+lineage.primaryDi} target="_blank" rel="noreferrer">U.S. label record for model {lineage.reference}</a> lists {decision}. {ids.length===1?'This FDA recall detail cites the decision:':'These FDA recall details cite the decision:'}</p>
  <ul>{ids.map(id=><li key={id}><a data-finding-opener={'ddi:decision:'+decision+':'+id} data-finding-destination={headingFor(id)} href={exactUSProduct(id)}>FDA recall {id}</a></li>)}</ul>
  <p>The links document what these records say, not current authorization, transfer of ownership, or a lot-specific decision.</p>
 </div>;
}

export function FdaDdiHistoricalApplicant(){
 const row=lineage.historicalDecision;
 return <section className="ledger" aria-labelledby={'historical-'+row.id}>
  <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
  <h2 tabIndex={-1} id={'historical-'+row.id}>Historical FDA decision {row.id}</h2>
  <dl>
   <dt>Device name as filed</dt><dd>{row.deviceAsFiled}</dd>
   <dt>Applicant as filed</dt><dd>{row.applicantAsFiled}</dd>
   <dt>FDA decision date</dt><dd><time dateTime={row.date}>{row.date}</time></dd>
   <dt>FDA decision</dt><dd>Substantially Equivalent ({row.decisionCode})</dd>
   <dt>FDA product code</dt><dd>{row.productCode}</dd>
  </dl>
  <p><a href={row.source} target="_blank" rel="noreferrer">Open exact FDA decision {row.id}</a></p>
  <FdaDdiRecallsFromDecision decision={row.id}/>
  <FdaDdiKitAnalyzerLinks/>
 </section>;
}

export const fdaDdiHistoricalKey=lineage.historicalDecision.id;
