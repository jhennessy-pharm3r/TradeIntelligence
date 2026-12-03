import {useState,useId} from 'react';
import {parseRoute,type Release,type Route} from './model';
import {useAnalyticalHash,carryAnalysisParams} from './analytics/AnalyticalTable';
import {materialTableId} from './material-evidence';
import {jurisdictions,topics,coverage} from './regulatory-source-register';
import {hardwareReadiness,hardwareReadinessExport,missingHardwareInputs} from './hardware-assessment-readiness';
import {publicWorkspaceUrl} from './public-workspaces';
import './hardware-assessment-readiness.css';

export function HardwareAssessmentReadiness({release,route}:{release:Release;route:Route}){
  const id=useId();
  const [rowId,setRowId]=useState(''),[jurisdiction,setJurisdiction]=useState('US'),[topic,setTopic]=useState('device');
  const hash=useAnalyticalHash();
  const {rows,selected,question,context}=hardwareReadiness(release,route,rowId,jurisdiction,topic,hash);
  const download=()=>{
    const current=window.location.hash;
    const data=hardwareReadinessExport(release,parseRoute(current),rowId,jurisdiction,topic,current);
    if(!data)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='public-hardware-assessment-readiness.json';
    document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  return <section className="har" aria-labelledby={id+'heading'}>
    <h3 id={id+'heading'}>Exact accessory assessment readiness</h3>
    <p>Start with a documented REF and part. Select a jurisdiction and source topic to identify research gaps; this is not a product-specific regulatory determination.</p>
    <p>{rows.length} matching hardware material observations. The picker follows the register's search and material/REF filters, not pagination.</p>
    <div className="har-controls">
      <label>Indexed REF and material<select value={selected?.id??''} onChange={e=>setRowId(e.target.value)}>
        <option value="">Select documented observation</option>{rows.map(r=><option key={r.id} value={r.id}>REF {r.cells.ref} · {r.cells.material} · {r.cells.component}</option>)}
      </select></label>
      <label>Research jurisdiction<select value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)}>
        {Object.entries(jurisdictions).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Research source topic<select value={topic} onChange={e=>setTopic(e.target.value)}>
        {Object.entries(topics).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
    </div>
    <div className="har-grid">
      <div><h4>Documented product observation</h4>
      {selected?<><p><strong>REF {selected.cells.ref} · {selected.cells.material}</strong></p><p>{selected.cells.product} · {selected.cells.component}</p>
        <p>Vietnam official index only. Grade and verified revision date not established.</p>
        <p>Locator: {selected.cells.locator}</p>{selected.detail&&<a href={carryAnalysisParams(selected.detail.href,hash,materialTableId)}>Open indexed product evidence</a>}</>:
        <p>{rows.length?'Choose an observation from the matching hardware register rows.':'No matching observations; adjust the hardware register filters.'}</p>}</div>
      <div><h4>Assessment state</h4><strong>Not assessed</strong><p>Required evidence before qualified review:</p>
        <ul>{missingHardwareInputs.map(value=><li key={value}>{value}</li>)}</ul></div>
    </div>
    <h4>Independent regulatory source context</h4>
    <p>These sources match the research selections, not the product or its material. A source pointer is not a reviewed control or requirement.</p>
    <p role="status" aria-label="Research source count">{context.length} selected source slices</p>
    {context.length?<ul className="har-sources">{context.map(r=><li key={r.id}><details><summary>{r.title} · {coverage[r.coverage]}</summary>
      <p>{r.authority} · {r.locator}</p><p>{r.scope}</p><p><strong>Gap:</strong> {r.gap}</p>
      <a href={r.source} target="_blank" rel="noreferrer">Official source (new tab)</a></details></li>)}</ul>:
      <p>No reviewed source slice for this research selection. This is a coverage gap, not evidence of no obligation.</p>}
    <div className="har-actions"><a rel="noreferrer" href={publicWorkspaceUrl(window.location.href,'regulatory-sources')}>Open full regulatory source register</a>
      <button type="button" disabled={!selected||!question} onClick={download}>Download readiness JSON</button></div>
  </section>;
}
