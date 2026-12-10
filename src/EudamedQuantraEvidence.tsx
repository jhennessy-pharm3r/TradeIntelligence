import type {Route} from './model';
import data from './eudamed-quantra.runtime.json';

const api='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=';
const norm=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
type DeviceRow=[primaryDi:string,reference:string,tradeName:string,sourceRowId:string,exactUsMatch:boolean];
const rowsAsFiled=data.rows as DeviceRow[];
const [qplusAnalyzer,qplusViewer]=data.usComparators;
export function selectEudamedQuantraEvidence(route:Route){
 if(route.page!=='products'||route.record||route.jurisdiction)return [];
 const q=norm(route.q);
 if(!q)return [];
 if(q==='quantra eudamed'||q===norm(data.basicDi))return rowsAsFiled;
 return rowsAsFiled.filter(([di,reference,name])=>[di,reference,name].map(norm).includes(q));
}

export function EudamedQuantraEvidence({route}:{route:Route}){
 const rows=selectEudamedQuantraEvidence(route);
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby="quantra-eudamed-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="quantra-eudamed-title" tabIndex={-1}>Quantra analyzer, viewer and accessories in EUDAMED</h2>
  <p>Five records share basic identifier {data.basicDi} in the December 9, 2026 extract. One is the HS-001 analyzer. The other four have separate device identifiers and describe accessories or a viewer, not additional analyzers.</p>
  <ul className="records">{rows.map(([di,reference,name,sourceRowId,exactUsMatch])=><li key={di}><article aria-label={reference+' in EUDAMED'}>
    <h3>{name}</h3>
    <dl><dt>EU reference</dt><dd>{reference}</dd><dt>Primary device identifier</dt><dd>{di}</dd><dt>EU manufacturer as filed</dt><dd>{data.manufacturer.join(' · ')}</dd><dt>EU source row ID</dt><dd>{sourceRowId}</dd></dl>
    {exactUsMatch?<p>The U.S. record also identifies the cleaning cartridge as model {reference} with this exact primary identifier. <a href={api+di} target="_blank" rel="noreferrer">Original AccessGUDID record</a></p>:<p>AccessGUDID returned no record for this exact identifier on December 10, 2026. That does not establish U.S. market or authorization status.</p>}
   </article></li>)}</ul>
  <details><summary>Original sources and look-alike records</summary>
   <ul><li><a href={data.documentation} target="_blank" rel="noreferrer">European Commission · EUDAMED extract</a></li>
    {qplusAnalyzer&&<li><a href={api+qplusAnalyzer} target="_blank" rel="noreferrer">U.S. QPlus analyzer HS-002</a>: not the EU HS-001.</li>}
    {qplusViewer&&<li><a href={api+qplusViewer} target="_blank" rel="noreferrer">U.S. QPlus viewer KT-0039</a>: not the EU viewer KT-0016.</li>}
   </ul>
   <p>Grouping identifiers and similar names don’t establish compatibility, regulatory equivalence, availability or shipments.</p>
  </details>
 </section>;
}
