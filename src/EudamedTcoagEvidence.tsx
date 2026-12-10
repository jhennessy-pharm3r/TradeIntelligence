import type {Route} from './model';
import receipt from '../lanes/d-i-eudamed-tcoag-20261210/receipt.json';

const norm=(s:string)=>s.trim().toLowerCase().replace(/[®™]/g,'').replace(/\s+/g,' ');
export function selectEudamedTcoagEvidence(route:Route){
  if(route.page!=='products'||route.record||route.jurisdiction)return [];
  const q=norm(route.q);
  if(!q)return [];
  return receipt.rows.filter(r=>q==='tcoag eudamed'||q===r.primaryDi||r.eu.some(e=>
    [e.REFERENCE,e.BASIC_UDI,e.TRADE_NAME].some(s=>norm(s)===q))||
    Boolean(r.us&&q===norm(r.us.brandName)));
}

export function EudamedTcoagEvidence({route}:{route:Route}){
  const rows=selectEudamedTcoagEvidence(route);
  if(!rows.length)return null;
  return <section className="ledger" aria-labelledby="eudamed-tcoag-title">
    <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
    <h2 id="eudamed-tcoag-title" tabIndex={-1}>Tcoag device identifiers across registers</h2>
    <p>The December 9, 2026 EUDAMED extract has 69 rows under Tcoag Ireland’s manufacturer ID, representing 61 distinct primary device identifiers. Eight identifiers each appear on two registry rows. Count the identifier once, but keep both records.</p>
    <details><summary>How to read this comparison</summary><ul>
      <li><a href={receipt.extract.documentation} target="_blank" rel="noreferrer">European Commission · EUDAMED extract documentation</a></li>
      <li><a href={receipt.guidance} target="_blank" rel="noreferrer">European Commission · device registration guide</a></li>
    </ul><p>The Commission explains that a device may reuse its primary identifier between legacy and regulation registrations. The extract shows separate row IDs and registration fields. It does not by itself prove a migration date, certificate status, market availability or a shipment. The U.S. rows shown here match the exact primary identifier and an independently checked model or catalogue reference. A match does not establish equivalent authorizations.</p></details>
    <ul className="records">{rows.map(row=><li key={row.primaryDi}><article aria-label={'Tcoag device '+row.primaryDi}>
      <h3>{row.us?.brandName.trim()||row.eu.find(e=>e.BASIC_UDI!==('B-'+row.primaryDi))?.TRADE_NAME.trim()||row.eu[0].TRADE_NAME.trim()}</h3>
      <p><strong>Primary device identifier:</strong> {row.primaryDi}</p>
      <p>EU manufacturer as filed: {receipt.manufacturer.asFiled} · {receipt.manufacturer.srn}</p>
      {row.eu.length>1&&<p>Two EUDAMED records share this primary identifier. The catalogue reference agrees; the registration identifiers are different.</p>}
      <ul>{row.eu.map(e=><li key={e.UUID}>
        <strong>{e.BASIC_UDI==='B-'+row.primaryDi?'Legacy EUDAMED DI':'Basic identifier as filed'}:</strong> {e.BASIC_UDI}<br/>
        EU reference: {e.REFERENCE} · {e.TRADE_NAME.trim()}<br/>
        Source row ID: {e.UUID}
      </li>)}</ul>
      {row.us&&<p>U.S. labeler as filed: {row.us.companyName} · U.S. model: {row.us.versionModelNumber} · <a href={'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+row.primaryDi} target="_blank" rel="noreferrer">Original AccessGUDID record</a></p>}
    </article></li>)}</ul>
  </section>;
}
