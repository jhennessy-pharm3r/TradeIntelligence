import {useId,useMemo,useRef,useState,useLayoutEffect} from 'react';
import {regulatorySourceRows} from './regulatory-source-register-data';
import {automation,blankFilters,coverage,coverageMatrix,jurisdictions,registerAsOf,registerLimit,sourceExport,sourceFilter,sourceReceiptUrl,topics,type RegisterFilter,type SourceRow} from './regulatory-source-register';
import './regulatory-source-register.css';

const optionEntries=(o:Record<string,string>)=>Object.entries(o).sort((a,b)=>a[1].localeCompare(b[1],'en'));
const authorities=optionEntries(Object.fromEntries(regulatorySourceRows.map(row=>[row.authority,row.authority])));
const CellLabel=({children}:{children:string})=><span className="reg-source-cell-label" aria-hidden="true">{children}</span>;
function download(content:string,format:'csv'|'json'){
 const url=URL.createObjectURL(new Blob([content],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='regulatory-source-coverage.'+format;
 document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const details=(r:SourceRow):readonly [string,string][]=>[
 ['Issuer jurisdiction',jurisdictions[r.jurisdiction]],['Authority',r.authority],['Topic',topics[r.topic]],['Source basis',r.basis],
 ['Record grain',r.grain],['Supported identifiers',r.identifiers],['Source locator',r.locator],['Format',r.format],
 ['Published cadence',r.cadence],['Source edition',r.edition??'Not established'],['Edition means',r.editionMeans],
 ['Project review date',r.reviewedOn??'See individual receipt'],['Effective interval','Not assessed'],
 ['Ingestion and coverage',coverage[r.coverage]],['Machine-readiness',automation[r.automation]],['Reuse boundary',r.rights],
 ['Reviewed scope',r.scope],['Open gap',r.gap],['Next review',r.next],['Review priority',r.priority],
];
export function RegulatorySourceRegister(){
 const id=useId(), [filters,setFilters]=useState<RegisterFilter>(blankFilters), [selected,setSelected]=useState('');
 const rows=useMemo(()=>sourceFilter(regulatorySourceRows,filters),[filters]), matrix=useMemo(()=>coverageMatrix(rows),[rows]);
 const active=rows.find(r=>r.id===selected);
 const heading=useRef<HTMLHeadingElement>(null), opener=useRef<HTMLButtonElement>(null), restore=useRef(false);
 useLayoutEffect(()=>{
  if(active)heading.current?.focus();
  else if(restore.current){restore.current=false;opener.current?.focus();}
 },[active]);
 function set<K extends keyof RegisterFilter>(k:K,v:RegisterFilter[K]){
  setSelected('');setFilters(f=>({...f,[k]:v}));
 }
 function facet(key:Exclude<keyof RegisterFilter,'query'>,label:string,opts:readonly [string,string][],any='All'){
  return <label key={key}>{label}<select value={filters[key]} onChange={e=>set(key,e.currentTarget.value)}>
   {any&&<option value="">{any}</option>}{opts.map(([k,v])=><option key={k} value={k}>{v}</option>)}
  </select></label>;
 }
 const close=()=>{restore.current=true;setSelected('');};
 return <section className="reg-source-workspace" aria-labelledby={id+'title'}>
  <div className="reg-source-intro"><p className="kicker">PUBLIC SOURCE COVERAGE · SEPARATE FROM CASE ASSESSMENT</p>
   <h2 id={id+'title'}>Regulatory source coverage</h2>
   <p>{registerLimit}</p>
   <p>Fixed review cohort · <time dateTime={registerAsOf}>{registerAsOf}</time> · one row per selected source slice. Filters apply to this workspace only.</p>
  </div>
  <div className="reg-source-controls" role="group" aria-label="Source coverage filters">
   <label>Search public source metadata<input type="search" value={filters.query} onChange={e=>set('query',e.currentTarget.value)} maxLength={160} /></label>
   {facet('jurisdiction','Source jurisdiction',optionEntries(jurisdictions))}
   {facet('authority','Authority',authorities)}
   {facet('topic','Topic',optionEntries(topics))}
   {facet('coverage','Coverage status',optionEntries(coverage))}
   {facet('automation','Machine-readiness',optionEntries(automation))}
   {facet('order','Sort sources',[['title','Source title'],['priority','Review priority'],['reviewed','Latest reviewed first']],'')}
   <button type="button" onClick={()=>{setSelected('');setFilters(blankFilters);}}>Clear source filters</button>
  </div>
  <div className="reg-source-summary">
   <p role="status">{rows.length} of {regulatorySourceRows.length} selected public sources shown.</p>
   <button type="button" disabled={!rows.length} onClick={()=>download(sourceExport(regulatorySourceRows,rows.map(r=>r.id)).csv,'csv')}>Download source CSV</button>
   <button type="button" disabled={!rows.length} onClick={()=>download(sourceExport(regulatorySourceRows,rows.map(r=>r.id)).json,'json')}>Download source JSON</button>
  </div>
  <details className="reg-source-matrix">
   <summary>Coverage matrix · jurisdiction × authority × topic</summary>
   <p>Only groups represented in this review appear. A category omitted within a group is not a coverage or legal conclusion.</p>
   {matrix.length>0?<table role="table"><caption>Selected source slices by coverage state</caption>
    <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Jurisdiction and authority</th><th role="columnheader" scope="col">Topic</th><th role="columnheader" scope="col">Source counts</th></tr></thead>
    <tbody role="rowgroup">{matrix.map(m=><tr role="row" key={[m.jurisdiction,m.authority,m.topic].join(':')}>
     <th role="rowheader" scope="row">{jurisdictions[m.jurisdiction]}<small>{m.authority}</small></th><td role="cell"><CellLabel>Topic</CellLabel>{topics[m.topic]}</td>
     <td role="cell"><CellLabel>Source counts</CellLabel>{(Object.entries(m.counts) as [keyof typeof coverage,number][]).filter(([,n])=>n>0)
       .map(([k,n])=><span key={k}>{coverage[k]}: {n}</span>)}</td>
    </tr>)}</tbody></table>:<p>No reviewed groups match these filters.</p>}
  </details>
  {active&&<article className="reg-source-record" aria-labelledby={id+'record'} id={id+'detail'} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();close();}}}>
   <h3 id={id+'record'} ref={heading} tabIndex={-1}>{active.title}</h3>
   <p className="kicker">SOURCE ID · {active.id}</p>
   <dl>{details(active).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   <p className="reg-source-actions"><a href={active.source} target="_blank" rel="noreferrer">Official source (new tab)</a>
    <a href={sourceReceiptUrl(active.receipt)} target="_blank" rel="noreferrer">Project review receipt (new tab)</a>
    <button type="button" onClick={close}>Close source details</button></p>
  </article>}
  {rows.length?<table role="table" className="reg-source-table">
   <caption>Public regulatory source and gap register</caption>
   <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Source and authority</th><th role="columnheader" scope="col">Coverage and readiness</th><th role="columnheader" scope="col">Gap</th></tr></thead>
   <tbody role="rowgroup">{rows.map(r=><tr role="row" key={r.id}><th role="rowheader" scope="row"><button type="button" aria-expanded={r.id===active?.id} aria-controls={r.id===active?.id?id+'detail':undefined}
    onClick={e=>{opener.current=e.currentTarget;setSelected(r.id);}}>Read {r.title}</button><small>{jurisdictions[r.jurisdiction]} · {r.authority}</small></th>
    <td role="cell"><CellLabel>Coverage and readiness</CellLabel>{coverage[r.coverage]}<small>{automation[r.automation]}</small></td><td role="cell"><CellLabel>Gap</CellLabel>{r.gap}</td></tr>)}</tbody>
  </table>:<p>No reviewed sources match these filters. This does not establish absence outside the selected cohort.</p>}
 </section>;
}
