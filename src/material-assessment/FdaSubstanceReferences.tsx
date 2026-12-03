import {useState} from 'react';
import {blankReferenceFilter,filterSubstanceReferences,referenceExport,referenceGroups,referenceLimit,substanceReferences,type ReferenceFilter} from './fda-substance-references';
import './fda-substance-references.css';

const mappings=[...new Set(substanceReferences.map(r=>r.casMapping).filter((v):v is NonNullable<typeof v>=>v!==null))].sort();
function download(format:'csv'|'json',rows:ReturnType<typeof filterSubstanceReferences>){
 const url=URL.createObjectURL(new Blob([referenceExport(rows,format)],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='fda-substance-references.'+format;
 document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function FdaSubstanceReferences(){
 const [filters,setFilters]=useState<ReferenceFilter>(blankReferenceFilter);
 const set=(k:keyof ReferenceFilter,v:string)=>setFilters(f=>({...f,[k]:v}));
 const rows=filterSubstanceReferences(substanceReferences,filters);
 return <section className="substance-references ma-box" aria-labelledby="substance-reference-title">
  <p className="kicker">FDA · SEPARATE PUBLIC SUBSTANCE REFERENCE</p>
  <h2 id="substance-reference-title">Substance identifier references</h2>
  <p>{referenceLimit}</p>
  <p className="substance-reference-alert"><strong>Identifier collision:</strong> three different selected UNIIs share the FDA-listed CAS mapping 9041-08-1. Do not deduplicate by CAS alone or assign one of these references to a product based on a broad name. A plasma fraction is not interchangeable with human plasma.</p>
  <p className="ma-small">Eight FDA registry pages inspected on 2026-12-03; original-byte replay and independent source review remain open. CAS values below are FDA-listed mappings, not newly verified CAS Registry assignments. An unknown mapping means none was recorded for this bounded witness, not that none exists.</p>
  <div className="ma-controls">
   <label>Reference label group<select value={filters.group} onChange={e=>set('group',e.currentTarget.value)}><option value="">All groups</option>{Object.entries(referenceGroups).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
   <label>FDA-listed CAS mapping<select value={filters.cas} onChange={e=>set('cas',e.currentTarget.value)}><option value="">All mappings</option>{mappings.map(c=><option key={c}>{c}</option>)}<option value="unknown">Not recorded</option></select></label>
   <label>Search public reference identifiers<input type="search" maxLength={120} value={filters.query} onChange={e=>set('query',e.currentTarget.value)} /></label>
  </div>
  <div className="ma-toolbar">
   <p role="status"><strong>{rows.length} of {substanceReferences.length}</strong> selected reference records</p>
   <div className="ma-export"><button type="button" onClick={()=>setFilters(blankReferenceFilter)}>Clear reference filters</button>
    <button type="button" disabled={!rows.length} onClick={()=>download('csv',rows)}>Download reference CSV</button>
    <button type="button" disabled={!rows.length} onClick={()=>download('json',rows)}>Download reference JSON</button></div>
  </div>
  {rows.length?<table className="ma-table" role="table" aria-label="Selected FDA substance identifier references">
   <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Registry preferred name and UNII</th><th role="columnheader" scope="col">Mappings, reference scope and source</th></tr></thead>
   <tbody role="rowgroup">{rows.map(r=><tr role="row" key={r.unii}>
    <th role="rowheader" scope="row">{r.preferredName}<span className="ma-family">UNII {r.unii}</span></th>
    <td role="cell"><strong className="ma-result">{r.relationship}</strong>
     <p>FDA-listed CAS mapping: {r.casMapping??'Not recorded'}</p>
     <p className="ma-small">Selected aliases: {r.aliases.join('; ')}</p>
     <p className="ma-small">{referenceGroups[r.group]} · Product association not established.</p>
     <a href={r.sourceUrl} target="_blank" rel="noreferrer">Open FDA registry record (new tab)</a></td>
   </tr>)}</tbody>
  </table>:<p>No selected references match. This is not an exhaustive registry search.</p>}
  <p className="ma-small">The bovine factor Xa and unspecified chromogenic substrate labels remain outside this bounded registry example set. No negative registry or material-absence finding is made.</p>
 </section>;
}
