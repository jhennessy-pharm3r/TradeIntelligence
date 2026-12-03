import {useMemo,useState} from 'react';
import {dateOptions,evaluateMaterialEvidence,jurisdictions,materialAssessmentVersion,outcomeLabels,preparePublicMaterials,
  publicAssessmentCsv,publicAssessmentExport,referenceDate,topics,type EvidenceRow,type Outcome,
  type PublicMaterialExample,type PublicMaterialSource} from './material-assessment';
import './material-assessment.css';
import {FdaReagentEvidence} from './FdaReagentEvidence';
import {FdaSubstanceReferences} from './FdaSubstanceReferences';

export type MaterialAssessmentWorkspaceProps={
  examples:readonly PublicMaterialExample[];
  source?:PublicMaterialSource;
};

function download(body:string,type:string,name:string){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}));
  a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),5000);
}

const shortOutcome:Record<Outcome,string>={
  'documented-reference':'Ref.','source-context-only':'Context','insufficient':'Missing',
  'outside-scope':'Out','conflicting':'Conflict','not-assessed':'Held',
};

function EvidenceDetail({row}:{row:EvidenceRow}){
  const {material}=row;
  return <details className="ma-detail">
    <summary>Evidence and limits for {material.abbreviation??material.name}</summary>
    <p>{row.summary}</p>
    {material.witness&&<p><strong>Material source:</strong> {material.witness.publisher} · {material.witness.locator}.
      {' '}<time dateTime={material.witness.date}>{material.witness.date}</time> ({material.witness.dateKind.toLowerCase()}).
      {' '}<a href={material.witness.url} target="_blank" rel="noreferrer">Audit this material source (new tab)</a>.</p>}
    {!!row.context.length&&<ul>{row.context.map(c=><li key={c.id}>
      {c.publisher} · {c.locator} · <time dateTime={c.date}>{c.date}</time> ({c.dateKind.toLowerCase()}).
      {' '}<a href={c.url} target="_blank" rel="noreferrer">Audit {c.locator} (new tab)</a>.
    </li>)}</ul>}
    {!!row.missing.length&&<><p><strong>Evidence gap</strong></p><ul>{row.missing.map(item=><li key={item}>{item}</li>)}</ul></>}
    <p>Exact product, organization, facility, market and trade association: not established.</p>
  </details>;
}

export function MaterialAssessmentWorkspace({examples,source}:MaterialAssessmentWorkspaceProps){
  const inventory=useMemo(()=>preparePublicMaterials(examples,source),[examples,source]);
  const [jurisdiction,setJurisdiction]=useState('GB');
  const [topic,setTopic]=useState('material-reference');
  const [date,setDate]=useState(referenceDate);
  const [material,setMaterial]=useState('');
  const [outcome,setOutcome]=useState('');
  const [order,setOrder]=useState('asc');
  const evaluated=inventory.map(item=>evaluateMaterialEvidence(item,{jurisdiction,topic,date}));
  const checked=evaluated.filter(r=>!material||r.material.id===material);
  const visible=checked.filter(r=>!outcome||r.outcome===outcome)
    .sort((a,b)=>order==='desc'?b.material.name.localeCompare(a.material.name):a.material.name.localeCompare(b.material.name));
  const outcomes=(Object.keys(outcomeLabels) as Outcome[]).map(k=>({key:k,count:checked.filter(r=>r.outcome===k).length}));
  const publicJson=()=>JSON.stringify({
    schema:materialAssessmentVersion,scenario:visible[0]?.scenario??null,
    scope:'Public generic example evidence only; no actual links, applicability, status or requirements determined.',
    included_count:visible.length,rows:publicAssessmentExport(visible),
  },null,2)+'\n';
  const reset=()=>{setJurisdiction('GB');setTopic('material-reference');setDate(referenceDate);setMaterial('');setOutcome('');setOrder('asc');};
  return <><FdaReagentEvidence/><FdaSubstanceReferences/><section className="material-assessment" aria-labelledby="material-assessment-title">
    <div className="ma-heading">
      <p className="kicker">PUBLIC DEMO · EVIDENCE SCOPE</p>
      <h2 id="material-assessment-title">Material Exposure Assessment</h2>
      <p>Review what published material evidence can establish, and what is missing. This tool uses bundled examples only. It does not determine requirements, approval, or compliance.</p>
    </div>
    <div className="ma-summary" aria-label="Cohort scope">
      <div><strong>{inventory.filter(x=>x.evidence==='known').length}</strong><span>Published examples</span></div>
      <div><strong>None verified</strong><span>Exact product links in generic examples</span></div>
      <div><strong>Not assessed</strong><span>Regulatory applicability</span></div>
    </div>
    <div className="ma-box">
      <h3>Choose an evidence question</h3>
      <p className="ma-small">The date selects a source sample, not the legal or licence status on that day.</p>
      <div className="ma-controls">
        <label>Evidence jurisdiction<select value={jurisdiction} onChange={e=>{setJurisdiction(e.target.value);setOutcome('');}}>
          <option value="">Unknown</option>{jurisdictions.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Evidence topic<select value={topic} onChange={e=>{setTopic(e.target.value);setOutcome('');}}>
          <option value="">Unknown</option>{topics.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Source sample date<select value={date} onChange={e=>{setDate(e.target.value);setOutcome('');}}>
          <option value="">Unknown or other day</option>{dateOptions.map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>
      </div>
      <details className="ma-method">
        <summary>How to read these results</summary>
        <p>The source jurisdiction identifies the publisher. Product identity, origin, destination, use, technical attributes, trade and partner relationships are not supplied. None is inferred from a packaging label or from an administrative reference.</p>
        <p>Dates are separately typed: UK publisher update, U.S. observed legal text, or Canadian reference capture. None establishes an applicable effective interval. Specialist topics remain unassessed.</p>
        {source&&inventory.some(m=>m.evidence==='known')&&<p>Material facts are adapted from the Department for Environment, Food &amp; Rural Affairs publication dated 4 September 2025, with the page’s Open Government Licence v3.0 notice. No raw source is bundled. <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" target="_blank" rel="noreferrer">Licence terms (new tab)</a>.</p>}
      </details>
    </div>
    <details className="ma-box ma-matrix">
      <summary>Compare evidence by jurisdiction</summary>
      <p className="ma-small">The selected topic and source date stay fixed. Choose a cell to show that material and jurisdiction in the register.</p>
      <p className="ma-small">Ref. = documented reference · Out = outside source scope · Held = not assessed</p>
      {inventory.length?<table className="ma-matrix-table" aria-label="Material by evidence jurisdiction">
        <thead><tr><th scope="col">Material</th>{jurisdictions.map(([key,name])=><th scope="col" key={key} aria-label={name}>{key}</th>)}</tr></thead>
        <tbody>{inventory.map(m=><tr key={m.id}><th scope="row">{m.abbreviation??m.name}</th>
          {jurisdictions.map(([key,name])=>{
            const result=evaluateMaterialEvidence(m,{jurisdiction:key,topic,date}).outcome;
            const selected=key===jurisdiction&&m.id===material;
            return <td key={key}><button type="button" aria-pressed={selected}
              aria-label={m.name+' · '+name+' · '+outcomeLabels[result]}
              onClick={()=>{setJurisdiction(key);setMaterial(m.id);setOutcome('');}}>{shortOutcome[result]}</button></td>;
          })}
        </tr>)}</tbody>
      </table>:<p>No checked public example cohort is available to compare.</p>}
    </details>
    <div className="ma-box">
      <div className="ma-register-heading"><h3>Public material register</h3><button type="button" onClick={reset}>Reset</button></div>
      <div className="ma-controls">
        <label>Material<select value={material} onChange={e=>setMaterial(e.target.value)}>
          <option value="">All bundled materials</option>
          {inventory.map(row=><option key={row.id} value={row.id}>{row.abbreviation??row.name}</option>)}
        </select></label>
        <label>Evidence result<select value={outcome} onChange={e=>setOutcome(e.target.value)}>
          <option value="">All evidence results</option>
          {outcomes.map(row=><option key={row.key} value={row.key}>{outcomeLabels[row.key]} ({row.count})</option>)}
        </select></label>
        <label>Sort material<select value={order} onChange={e=>setOrder(e.target.value)}>
          <option value="asc">Name A to Z</option><option value="desc">Name Z to A</option>
        </select></label>
      </div>
      <div className="ma-toolbar">
        <p role="status"><strong>{visible.length} of {inventory.length}</strong> bundled examples shown</p>
        <div className="ma-export">
          <button type="button" disabled={!visible.length} onClick={()=>download(publicAssessmentCsv(visible),'text/csv;charset=utf-8','public-material-evidence.csv')}>Download material CSV</button>
          <button type="button" disabled={!visible.length} onClick={()=>download(publicJson(),'application/json;charset=utf-8','public-material-evidence.json')}>Download material JSON</button>
        </div>
      </div>
      {visible.length?<table className="ma-table" role="table" aria-label="Public material evidence">
        <thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader">Material and evidence grain</th><th scope="col" role="columnheader">Result for the selected question</th></tr></thead>
        <tbody role="rowgroup">{visible.map(row=><tr role="row" key={row.material.id}>
          <th scope="row" role="rowheader">{row.material.name}{row.material.abbreviation&&<span> ({row.material.abbreviation})</span>}
            <span className="ma-family">{row.material.evidence==='known'?row.material.family+' · Generic example only':'Reference not resolved'}</span></th>
          <td role="cell"><strong className="ma-result" data-evidence-result={row.outcome}>{outcomeLabels[row.outcome]}</strong>
            <EvidenceDetail row={row}/></td>
        </tr>)}</tbody>
      </table>:<p>{inventory.length?'No examples match the selected register filters.':'No checked public example cohort is available.'}</p>}
    </div>
  </section></>;
}
