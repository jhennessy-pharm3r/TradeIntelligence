import type {Route} from './model';
import evidence from '../lanes/d-i-eudamed-ddi-malaysia-20261210/receipt.json';

const normalized=(q:string)=>q.trim().toLowerCase().replace(/\s+/g,' ');
const family='sthemo ddi';
const roles=Object.fromEntries(evidence.malaysianRegistrations.map(r=>[r.reference,r]));

export function SthemoDdiMalaysiaRegistrationEvidence({route}:{route:Route}){
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='MY'))return null;
 const q=normalized(route.q);
 const rows=evidence.euDevices.filter(d=>q===family||[
   d.REFERENCE,'ref '+d.REFERENCE,d.TRADE_NAME,roles[d.REFERENCE]?.registration,
   ...(!route.jurisdiction?[d.PRIMARY_DI,d.BASIC_UDI]:[])
 ].some(value=>value&&normalized(value)===q));
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby="sthemo-ddi-malaysia-title">
  <p className="kicker">PRODUCT REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="sthemo-ddi-malaysia-title">sthemO DDi: Malaysian registrations</h2>
  <p>The assay (REF 01234) and its quality control (REF 01245) have separate registrations. The kit entries are not additional registered products. These registrations do not identify any recalled lot, sale or shipment.</p>
  <ul className="records">{rows.map(d=>{
   const r=roles[d.REFERENCE];if(!r)return null;
   return <li key={r.registration}><article aria-label={'Malaysia REF '+d.REFERENCE}>
    <h3>{r.productName} · REF {r.reference}</h3>
    <dl><dt>Malaysia registration</dt><dd>{r.registration}</dd><dt>Authorized representative</dt><dd>{r.representative}</dd>
     <dt>Registration dates as filed</dt><dd>{r.validFromAsFiled} to {r.validThroughAsFiled} (day/month/year)</dd>
     {!route.jurisdiction&&<><dt>EU primary device ID</dt><dd>{d.PRIMARY_DI}</dd><dt>EU basic device identifier</dt><dd>{d.BASIC_UDI}</dd></>}
    </dl>
    <p>Malaysia lists the product in entry {r.matchedProductRow}; the two other entries are kit components. {r.additionalRowsWithSameReference?'Both repeat the same catalogue reference.':'Neither lists an identifier.'}</p>
    <p><a href={r.url} target="_blank" rel="noreferrer">Open Malaysia registration {r.registration}</a> · register data dated <time dateTime={r.registerSiteDate}>{r.registerSiteDate}</time>.</p>
   </article></li>;
  })}</ul>
  {!route.jurisdiction&&<p>The <a href={evidence.euExtract.url} target="_blank" rel="noreferrer">European Commission device extract</a> lists the two device identities. The Malaysian pages match the product names and references; they don’t print the EU identifiers.</p>}
 </section>;
}
