import {useEffect,useId,useRef} from 'react';
import type {Claim,Release,Route} from '../model';
import {partnerLeadCoverageFor,partnerLeadReceiptHref} from '../partner-lead-evidence';
import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn} from './AnalyticalTable';
import {canonicalFindingRows,canonicalSourceRows,evidenceViewHref,evidenceViews,heldEvidenceRows,
  readEvidenceView,readSelectedLead,type EvidenceView} from './evidence-register';
import './evidence-register.css';

type Props={release:Release;route:Route;visible:readonly Claim[];geography?:string};
const findingColumns:AnalyticalColumn[]=[
  {key:'record',label:'Finding',primary:true},{key:'grain',label:'Reported grain'},{key:'publisher',label:'Publisher'},
  {key:'record_date',label:'Documented date'},{key:'status',label:'Evidence status'},
  {key:'topic',label:'Section',defaultVisible:false},{key:'jurisdiction',label:'Issuer jurisdiction',defaultVisible:false},
  {key:'source_class',label:'Source validation',defaultVisible:false},{key:'locator',label:'Source locator',defaultVisible:false},
  {key:'original_id',label:'Original identifier',defaultVisible:false},{key:'source_id',label:'Source ID',defaultVisible:false},
  {key:'date_precision',label:'Date precision',defaultVisible:false},{key:'date_basis',label:'Date basis',defaultVisible:false},
];
const findingFacets=[{key:'topic',label:'Section'},{key:'grain',label:'Record type'},{key:'jurisdiction',label:'Filter table issuer jurisdiction'},{key:'source_class',label:'Source validation'}];
const sourceColumns:AnalyticalColumn[]=[
  {key:'source',label:'Source',primary:true},{key:'publisher',label:'Publisher'},{key:'source_class',label:'Source validation'},
  {key:'findings',label:'Findings in this page scope'},{key:'retrieved_at',label:'Retrieved at (UTC)'},{key:'rights',label:'Redistribution scope'},
  {key:'source_id',label:'Source ID',defaultVisible:false},{key:'first_locator',label:'One qualifying locator',defaultVisible:false},
  {key:'original_sha256',label:'Original SHA-256',defaultVisible:false},
];
const sourceFacets=[{key:'source_class',label:'Source validation'},{key:'publisher',label:'Publisher'}];
const heldColumns:AnalyticalColumn[]=[
  {key:'lead',label:'Reviewed role lead',primary:true},{key:'status',label:'Disposition'},{key:'source_count',label:'Source locators'},
  {key:'reviewed_on',label:'Cohort reviewed on'},{key:'sources',label:'Publishers',defaultVisible:false},
  {key:'role',label:'Attributed role context',defaultVisible:false},{key:'context',label:'Cohort context',defaultVisible:false},
];
const titles:Record<EvidenceView,string>={published:'Published findings',sources:'Published source records',held:'Held role leads'};
const publicContext=(route:Route)=>({page:route.page,evidenceJurisdiction:route.jurisdiction||null,pageSearchApplied:!!route.q});

export function CanonicalFindingRegister({release,route,visible,geography}:Props){
  if(route.record)return null;
  return <AnalyticalTable id="published-evidence" title="Published findings" rows={canonicalFindingRows(release,route,visible,geography)}
    columns={findingColumns} facets={findingFacets} scope={{cohort:'canonical',grain:'One row per published finding',
      releaseId:release.releaseId,context:publicContext(route),
      limit:'Page filters define the input. Table controls refine this view and its own export only; they do not change the legacy download or imply a product or entity count.'}}/>;
}

export function EvidenceLibraryRegister({release,route,visible}:Props){
  const hash=useAnalyticalHash();
  const uid=useId();
  const focus=useRef<HTMLElement>(null);
  const mode=readEvidenceView(hash);
  const cohort=partnerLeadCoverageFor(route);
  const selected=mode==='held'?cohort?.leads.find(row=>row.id===readSelectedLead(hash)):undefined;
  const from=useRef<string|null>(null);
  useEffect(()=>{
    if(selected){focus.current?.focus();from.current=selected.id;}
    else if(from.current&&mode==='held'){
      const anchor=Array.from(document.querySelectorAll<HTMLElement>('[data-analytical-row]')).find(node=>node.dataset.analyticalRow===from.current)
        ?.querySelector<HTMLElement>('a');
      anchor?.focus();from.current=null;
    }
  },[mode,selected]);
  if(route.page!=='evidence'||route.record)return null;
  return <section className="evidence-analytics" aria-labelledby={uid+'-title'}>
    <h2 id={uid+'-title'}>Evidence registers</h2>
    <p>Inspect the records behind the demo. Published findings, their sources and unverified role leads use separate counts and exports.</p>
    <nav aria-label="Evidence register view">
      {evidenceViews.map(view=><a key={view} href={evidenceViewHref(route,hash,view)}
        aria-current={view===mode?'page':undefined}>{titles[view]}</a>)}
    </nav>
    {mode==='published'&&<CanonicalFindingRegister release={release} route={route} visible={visible}/>}
    {mode==='sources'&&<AnalyticalTable id="evidence-sources" title="Published source records" rows={canonicalSourceRows(release,route,visible)}
      columns={sourceColumns} facets={sourceFacets} scope={{cohort:'canonical',grain:'One row per source in the qualifying published findings',
        releaseId:release.releaseId,context:publicContext(route),
        limit:'Linked finding counts use the page scope before source-table filters. A source row opens one qualifying finding with in-app publisher, source location and provenance.'}}/>}
    {mode==='held'&&!cohort&&<p className="analytical-empty">This fixed six-lead review cannot be filtered by evidence jurisdiction or page search. Clear those page filters to inspect its supporting observations; no count is inferred for your selection.</p>}
    {mode==='held'&&cohort&&<AnalyticalTable id="evidence-held" title="Held role leads" rows={heldEvidenceRows(route)} columns={heldColumns}
      scope={{cohort:'candidate',grain:'One row per reviewed role lead',releaseId:release.releaseId,
        context:{page:'evidence',reviewedOn:cohort.reviewedOn},
        limit:'These source checks did not qualify as external partners. They are not part of published findings, confirmed partner counts or the legacy download. The review is not exhaustive.'}}/>}
    {selected&&<article className="evidence-analytics-detail" ref={focus} tabIndex={-1} aria-labelledby={uid+'-held'}>
      <h3 id={uid+'-held'}>{selected.name} · review detail</h3>
      <p>{selected.context} {selected.role}</p>
      <p><strong>Why held:</strong> {selected.hold}</p>
      <p><strong>Evidence still needed:</strong> {selected.next}</p>
      <ul aria-label="Reviewed source locators">{selected.sources.map(source=><li key={source.locator}>
        <strong>{source.publisher} · {source.type}</strong>{'portal' in source&&<> · Hosted by {source.portal}</>}<br/>
        {source.locator} · {accessLabelsForLead(source.access)}<br/>
        {source.dateMeaning}{source.date&&<>: <time dateTime={source.date}>{source.date}</time></>}
      </li>)}</ul>
      <p><a href={evidenceViewHref(route,hash,'held')}>Close role lead details</a> · <a href={partnerLeadReceiptHref} target="_blank" rel="noreferrer">Review cohort receipt (new tab)</a></p>
    </article>}
  </section>;
}
function accessLabelsForLead(access:string){
  return access==='original-bytes'?'Original verified':access==='official-index'?'Official index only':'Reviewed first-party record';
}
