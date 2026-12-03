import {historicalFeiProfile} from './stago-history/fei-profile';
import type {FacilityEvidenceRecord} from './fda-facility-evidence';
const fmt=(n:number)=>n.toLocaleString('en-US');
export function HistoricalFeiContext({record}:{record:FacilityEvidenceRecord}){
 const p=historicalFeiProfile(record.fei);if(!p)return null;
 return <section className="catalogue-reader" aria-labelledby="facility-historical-fei-title"><p className="kicker">REVIEWED UPSTREAM · EXACT REPORTED FEI</p><h4 id="facility-historical-fei-title">Historical FDA trade observations</h4>
 <p><strong>{fmt(p.lineObservations)} FDA line observations</strong> across {p.archiveMonthCount} archive months in the selected FEI cohort ({p.firstMonth} to {p.lastMonth}). {p.originCount} reported origins and {p.codeCount} FDA commodity codes.</p>
 <p>{record.kind==='unresolved'?'This weekly address remains unresolved. ':''}The exact identifier links the two source views, not a verified physical site, dated ownership, product, transaction or unique shipment. Archive receipt gaps remain unknown.</p><p><a href={p.tradeHref}>Explore historical FDA activity for FEI {record.fei} ↗</a></p></section>;
}
