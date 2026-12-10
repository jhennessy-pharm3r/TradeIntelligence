import type {Route} from './model';
import receipt from '../lanes/d-i-eudamed-quantra-20261210/receipt.json';

const api='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=';
const norm=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const qplusAnalyzer=receipt.us.find(x=>x.di==='00850003761039');
const qplusViewer=receipt.us.find(x=>x.di==='00850003761107');
export function selectEudamedQuantraEvidence(route:Route){
 if(route.page!=='products'||route.record||route.jurisdiction)return [];
 const q=norm(route.q);
 if(!q)return [];
 const selected=receipt.eu.filter(e=>[e.PRIMARY_DI,e.BASIC_UDI,e.REFERENCE,e.TRADE_NAME].map(norm).includes(q));
 return q==='quantra eudamed'?receipt.eu:selected;
}

export function EudamedQuantraEvidence({route}:{route:Route}){
 const rows=selectEudamedQuantraEvidence(route);
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby="quantra-eudamed-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="quantra-eudamed-title">Quantra analyzer, viewer and accessories in EUDAMED</h2>
  <p>Five records share basic identifier {receipt.scope.basicDi} in the December 9, 2026 extract. One is the HS-001 analyzer. The other four have separate device identifiers and describe accessories or a viewer, not additional analyzers.</p>
  <ul className="records">{rows.map(row=>{
   const us=receipt.us.find(u=>u.di===row.PRIMARY_DI);
   return <li key={row.PRIMARY_DI}><article aria-label={row.REFERENCE+' in EUDAMED'}>
    <h3>{row.TRADE_NAME}</h3>
    <dl><dt>EU reference</dt><dd>{row.REFERENCE}</dd><dt>Primary device identifier</dt><dd>{row.PRIMARY_DI}</dd><dt>EU manufacturer as filed</dt><dd>{row.MF_NAME} · {row.MF_SRN}</dd><dt>EU source row ID</dt><dd>{row.UUID}</dd></dl>
    {us?.status===200?<p>The U.S. record also identifies the cleaning cartridge as model {us.versionModelNumber} with this exact primary identifier. <a href={api+us.di} target="_blank" rel="noreferrer">Original AccessGUDID record</a></p>:<p>AccessGUDID returned no record for this exact identifier on December 10, 2026. That does not establish U.S. market or authorization status.</p>}
   </article></li>
  })}</ul>
  <details><summary>Original sources and look-alike records</summary>
   <ul><li><a href={receipt.extract.documentation} target="_blank" rel="noreferrer">European Commission · EUDAMED extract</a></li>
    {qplusAnalyzer&&<li><a href={api+qplusAnalyzer.di} target="_blank" rel="noreferrer">U.S. QPlus analyzer HS-002</a>: not the EU HS-001.</li>}
    {qplusViewer&&<li><a href={api+qplusViewer.di} target="_blank" rel="noreferrer">U.S. QPlus viewer KT-0039</a>: not the EU viewer KT-0016.</li>}
   </ul>
   <p>Grouping identifiers and similar names don’t establish compatibility, regulatory equivalence, availability or shipments.</p>
  </details>
 </section>;
}
