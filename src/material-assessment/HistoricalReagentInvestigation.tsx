import {useId,useState} from 'react';
import {filterReagentEvidence,reagentRows,reagentRoles,type ReagentFilter} from './fda-reagent-evidence';
import {historicalReagentInvestigation,historicalInvestigationCsv} from './historical-reagent-investigation';
import {regulatoryFamilies} from '../regulatory-exposure-overview';
import {coverage,jurisdictions} from '../regulatory-source-register';

export function HistoricalReagentInvestigation({filter,initialEvidenceId=''}:{filter:ReagentFilter;initialEvidenceId?:string}){
  const heading=useId();
  const [evidenceId,setEvidenceId]=useState(initialEvidenceId),[jurisdiction,setJurisdiction]=useState(''),[family,setFamily]=useState('');
  const options=filterReagentEvidence(reagentRows,filter);
  const selected=options.find(row=>row.id===evidenceId);
  // Keep the independent research context and any still-visible observation.
  // A filtered-out selection is cleared rather than silently revived on widening.
  const activeId=selected?.id??'';
  if(evidenceId&&!selected)setEvidenceId('');
  const result=historicalReagentInvestigation(filter,activeId,jurisdiction,family);
  const download=(format:'json'|'csv')=>{
    if(!result)return;
    const content=format==='csv'?historicalInvestigationCsv(filter,activeId,jurisdiction,family):JSON.stringify(result,null,2)+'\n';
    if(content===null)return;
    const url=URL.createObjectURL(new Blob([content],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='historical-reagent-investigation.'+format;
    document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return <section className="ma-box historical-investigation" aria-labelledby={heading}>
    <h3 id={heading}>Investigate historical reagent regulatory context</h3>
    <p>Choose a visible historical evidence observation and an independent regulatory research context. A source reference does not establish a material-to-rule relationship or applicability.</p>
    <div className="ma-controls">
      <label>Historical observation<select value={activeId} onChange={e=>setEvidenceId(e.currentTarget.value)}>
        <option value="">Select an observation</option>{options.map(row=><option key={row.id} value={row.id}>{row.product_family} · {row.material_name} · {reagentRoles[row.association_role]}</option>)}
      </select></label>
      <label>Research source jurisdiction<select value={jurisdiction} onChange={e=>setJurisdiction(e.currentTarget.value)}>
        <option value="">Choose source jurisdiction</option>{Object.entries(jurisdictions).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Research regulatory family<select value={family} onChange={e=>setFamily(e.currentTarget.value)}>
        <option value="">Choose regulatory family</option>{regulatoryFamilies.map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    {selected&&<p><strong>{selected.product_family} · {selected.material_name}</strong> · {reagentRoles[selected.association_role]} · {selected.decision_id}, {selected.source_locator}. <a href={selected.source_url} target="_blank" rel="noreferrer">FDA historical review (new tab)</a>.</p>}
    {result?<div aria-live="polite">
      <p><strong>Not assessed.</strong> {result.source_context_count} selected regulatory source slices. No material-to-rule match or current product association is established.</p>
      {!result.source_context_count?<p>No reviewed source slice in this context. This is a coverage gap, not evidence of no requirement.</p>:<ul>{result.source_context.map(r=><li key={String(r.id)}><strong>{r.title}</strong> · {coverage[r.coverage as keyof typeof coverage]}<p>{r.gap} {r.next}</p><a href={r.source??undefined} target="_blank" rel="noreferrer">Official source (new tab)</a>{' · '}<a href={r.receipt_url} target="_blank" rel="noreferrer">Pinned source receipt (new tab)</a></li>)}</ul>}
      <details className="ma-detail"><summary>Inputs still needed for applicability</summary><ul>{result.applicability_inputs_missing.map(item=><li key={item}>{item}</li>)}</ul><p>{result.limit}</p></details>
    </div>:<p>{options.length?'Select all three fields to prepare an investigation.':'No historical observation matches the active reagent filters.'}</p>}
    <button type="button" disabled={!result} onClick={()=>download('json')}>Download historical investigation JSON</button>{' '}
    <button type="button" disabled={!result} onClick={()=>download('csv')}>Download historical investigation CSV</button>
  </section>;
}
