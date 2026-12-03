import {useState} from 'react';
import {blankReagentFilter,filterReagentEvidence,reagentExport,reagentRoles,reagentRows,type ReagentFilter} from './fda-reagent-evidence';
import './fda-reagent-evidence.css';
import {HistoricalReagentInvestigation} from './HistoricalReagentInvestigation';

function download(format:'csv'|'json',rows:ReturnType<typeof filterReagentEvidence>){
  const url=URL.createObjectURL(new Blob([reagentExport(rows,format)],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='fda-historical-reagent-evidence.'+format;
  document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const options=(values:readonly string[])=>Array.from(new Set(values)).sort((a,b)=>a.localeCompare(b,'en'));
const products=options(reagentRows.map(r=>r.product_family));
const materials=Array.from(new Map(reagentRows.map(r=>[r.material_id,r.material_name])));
export function FdaReagentEvidence(){
  const [filters,setFilters]=useState<ReagentFilter>(blankReagentFilter);
  const rows=filterReagentEvidence(reagentRows,filters);
  const set=(key:keyof ReagentFilter,value:string)=>setFilters(previous=>({...previous,[key]:value}));
  return <section className="reagent-evidence ma-box" aria-labelledby="reagent-evidence-title">
    <p className="kicker">STAGO · HISTORICAL FDA MATERIAL EVIDENCE</p>
    <h2 id="reagent-evidence-title">Reagent material identity and association</h2>
    <p>Investigate named historical reagent families from three FDA-authored 510(k) reviews. Historical components, measured analytes and test samples are distinct. These records are not current formulations, exact commercial variants, shipment evidence, or regulatory assessments.</p>
    <div className="ma-summary" aria-label="Historical reagent cohort">
      <div><strong>{new Set(rows.map(r=>r.product_family)).size}</strong><span>Named product families in view</span></div>
      <div><strong>{rows.filter(r=>r.association_role==='component'||r.association_role==='component-subset').length}</strong><span>Historical component observations</span></div>
      <div><strong>{rows.filter(r=>r.association_role==='analyte').length}</strong><span>Analyte-only observations</span></div>
      <div><strong>{rows.filter(r=>r.association_role==='test-sample').length}</strong><span>Test-sample observations</span></div>
    </div>
    <p className="reagent-evidence-boundary"><strong>Source confidence:</strong> official FDA PDF bytes, page counts and relevant page anchors independently replayed. Source-specific factual labels only. The 510(k) decision date is historical and is not an effective date. No exact CAS, UNII, REF, UDI or current formulation is established by this cohort.</p>
    <div className="ma-controls">
      <label>Named reagent family<select value={filters.product} onChange={e=>set('product',e.currentTarget.value)}><option value="">All families</option>{products.map(p=><option key={p}>{p}</option>)}</select></label>
      <label>Reagent material identity<select value={filters.material} onChange={e=>set('material',e.currentTarget.value)}><option value="">All material names</option>{materials.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <label>Reagent association role<select value={filters.role} onChange={e=>set('role',e.currentTarget.value)}><option value="">All roles</option>{Object.entries(reagentRoles).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
    </div>
    <div className="ma-toolbar">
      <p role="status"><strong>{rows.length} of {reagentRows.length}</strong> historical source observations</p>
      <div className="ma-export"><button type="button" onClick={()=>setFilters(blankReagentFilter)}>Clear reagent filters</button>
        <button type="button" disabled={!rows.length} onClick={()=>download('csv',rows)}>Download reagent CSV</button>
        <button type="button" disabled={!rows.length} onClick={()=>download('json',rows)}>Download reagent JSON</button></div>
    </div>
    {rows.length?<table className="ma-table reagent-table" role="table" aria-label="Historical FDA reagent evidence">
      <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Named product family and material</th><th role="columnheader" scope="col">Evidence role and source</th></tr></thead>
      <tbody role="rowgroup">{rows.map(r=><tr role="row" key={r.id}>
        <th role="rowheader" scope="row">{r.product_family}<span className="ma-family">{r.material_name}{r.alias?' ('+r.alias+')':''}</span></th>
        <td role="cell"><strong className="ma-result">{reagentRoles[r.association_role]}</strong>
          <p>{r.source_locator} · FDA decision {r.decision_id} · <time dateTime={r.decision_date}>{r.decision_date}</time></p>
          <details className="ma-detail"><summary>Review source and identity gaps</summary>
            <p>Biological source label: {r.biological_origin??'Not established'}. Exact substance identifiers and variant are not established.</p>
            <p>Regulatory applicability: not assessed. {r.limit}</p>
            <p>Original publisher PDF: {r.source_original_bytes.toLocaleString('en-US')} bytes, SHA-256 <code>{r.source_sha256}</code>. <a href={r.source_acquisition_run} target="_blank" rel="noreferrer">Review original acquisition receipt (new tab)</a> (two matching captures; page anchors passed).</p>
            <p><a href={r.source_url} target="_blank" rel="noreferrer">Open FDA review page (new tab)</a> · <a href={r.register_url} target="_blank" rel="noreferrer">Open FDA decision record (new tab)</a></p>
          </details></td>
      </tr>)}</tbody></table>:<p>No historical evidence matches the selected filters. This does not establish absence.</p>}
    <HistoricalReagentInvestigation key={JSON.stringify(filters)} filter={filters}/>
    <details className="ma-method"><summary>Outstanding material evidence</summary><p>The original publisher PDFs for this cohort were downloaded twice and their bytes/page anchors checked. Pool Norm and later compatibility modification reviews have byte receipts but their page visual checks remain outstanding. Current exact product SDS/IFU are separate acquisition gates. No historical material association is propagated to a later 510(k), catalogue number, facility, or market. Generic packaging examples below are a separate cohort.</p></details>
  </section>;
}
