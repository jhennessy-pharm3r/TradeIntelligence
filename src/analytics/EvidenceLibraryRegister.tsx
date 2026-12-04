import {useEffect,useId,useRef} from 'react';
import type {Claim,Release,Route} from '../model';
import {partnerLeadCoverageFor,partnerLeadReceiptHref} from '../partner-lead-evidence';
import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn} from './AnalyticalTable';
import {canonicalFindingRows,canonicalSourceRows,evidenceViewHref,evidenceViews,heldEvidenceRows,
  readEvidenceView,readSelectedLead,type EvidenceView} from './evidence-register';
import {readSelectedCoverageGap,sourceCoverageGapLimit,sourceCoverageGapRows,sourceCoverageGaps} from './source-coverage-gaps';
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
const coverageColumns:AnalyticalColumn[]=[
  {key:'jurisdiction',label:'Registry jurisdiction',primary:true},{key:'publisher',label:'Publisher'},
  {key:'reviewed_on',label:'Review date (UTC)'},{key:'disposition',label:'Review outcome'},
  {key:'records_assessed',label:'Source rows assessed'},{key:'admitted',label:'Admitted in this review'},
  {key:'scope',label:'Review scope',defaultVisible:false},{key:'record_grain',label:'Source row grain',defaultVisible:false},
  {key:'locator',label:'Source locator',defaultVisible:false},{key:'rights',label:'Documented reuse scope',defaultVisible:false},
  {key:'reopen',label:'Evidence still needed',defaultVisible:false},
];
const coverageFacets=[{key:'jurisdiction',label:'Filter registry jurisdiction'},{key:'disposition',label:'Filter review outcome'}];
const titles:Record<EvidenceView,string>={published:'Published findings',sources:'Published source records',held:'Held role leads',coverage:'Source coverage gaps'};
const publicContext=(route:Route)=>({page:route.page,evidenceJurisdiction:route.jurisdiction||null,pageSearchApplied:!!route.q});

export function CanonicalFindingRegister({release,route,visible,geography}:Props){
  if(route.record)return null;
  return <AnalyticalTable wideMobileSort={route.page==='organization'} id="published-evidence" title="Published findings" rows={canonicalFindingRows(release,route,visible,geography)}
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
  const gap=mode==='coverage'?sourceCoverageGaps.find(row=>row.id===readSelectedCoverageGap(hash)):undefined;
  const activeDetailId=selected?.id??gap?.id;
  const from=useRef<{id:string;mode:EvidenceView}|null>(null);
  useEffect(()=>{
    if(activeDetailId){focus.current?.focus();from.current={id:activeDetailId,mode};}
    else if(from.current){
      if(from.current.mode===mode){
        const anchor=Array.from(document.querySelectorAll<HTMLElement>('[data-analytical-row]')).find(node=>node.dataset.analyticalRow===from.current?.id)
          ?.querySelector<HTMLElement>('a');
        anchor?.focus();
      }
      from.current=null;
    }
  },[mode,activeDetailId]);
  if(route.page!=='evidence'||route.record)return null;
  return <section className="evidence-analytics" aria-labelledby={uid+'-title'}>
    <h2 id={uid+'-title'}>Evidence registers</h2>
    <p>Inspect the records behind the demo. Published findings, their sources, held role leads and source coverage gaps use separate counts and exports.</p>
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
    {mode==='coverage'&&<AnalyticalTable id="evidence-coverage-gaps" title="Source coverage gaps"
      rows={sourceCoverageGapRows(id=>evidenceViewHref(route,hash,'coverage',id))}
      columns={coverageColumns} facets={coverageFacets} scope={{cohort:'supporting',grain:'One row per reviewed administrative register cohort',
        releaseId:release.releaseId,context:{page:'evidence',pageFiltersApplied:false},limit:sourceCoverageGapLimit}}/>}
    {gap&&<article className="evidence-analytics-detail" ref={focus} tabIndex={-1} aria-labelledby={uid+'-coverage'}>
      <h3 id={uid+'-coverage'}>{gap.jurisdiction} · source coverage review</h3>
      <p><strong>{gap.publisher}</strong> · Reviewed <time dateTime={gap.reviewedOn}>{gap.reviewedOn} UTC</time></p>
      <p>{gap.scope}</p>
      <p><strong>Source locator:</strong> {gap.locator}</p>
      <p><strong>What the review found:</strong> {gap.result}</p>
      <p><strong>Documented reuse scope:</strong> {gap.rights}</p>
      <p><strong>Evidence still needed:</strong> {gap.reopen}</p>
      <ul aria-label="Optional audit links">
        {gap.audit.map(link=><li key={link.href}><a href={link.href} target="_blank" rel="noreferrer">{link.label} (new tab)</a></li>)}
        <li><a href={'https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-'+gap.receipt}
          target="_blank" rel="noreferrer">Read the dated review receipt (new tab)</a></li>
      </ul>
      <p><a href={evidenceViewHref(route,hash,'coverage')}>Close source coverage review</a></p>
    </article>}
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
