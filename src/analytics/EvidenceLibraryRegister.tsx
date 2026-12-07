import {useEffect,useId,useLayoutEffect,useMemo,useRef,type MouseEvent} from 'react';
import {parseRoute,type Claim,type Release,type Route} from '../model';
import {evidenceJurisdictionOptions} from '../evidence-jurisdiction-options';
import {partnerLeadCoverageFor,partnerLeadReceiptHref} from '../partner-lead-evidence';
import {EvidenceRepositoryScopeControls} from './EvidenceRepositoryScopeControls';
import {evidenceRepositoryReceipt,hasEvidenceRepositoryScope,readEvidenceRepositoryScope} from './evidence-repository-scope';
import {AnalyticalTable,type AnalyticalColumn,type AnalyticalRow} from './AnalyticalTable';
import {canonicalFindingRows,canonicalSourceRows,evidenceCoverageFacets,evidenceCoverageJourney,evidenceCoverageOwner,evidenceFindingColumns,evidenceFindingFacets,evidenceSourceColumns,evidenceSourceFacets,evidenceViewHref,evidenceViews,heldEvidenceRows,
  readEvidenceView,readSelectedLead,type EvidenceView} from './evidence-register';
import {readSelectedCoverageGap,sourceCoverageGapLimit,sourceCoverageGapRows,sourceCoverageGaps} from './source-coverage-gaps';
import './evidence-register.css';

type Props={release:Release;route:Route;visible:readonly Claim[];geography?:string};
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
const titles:Record<EvidenceView,string>={published:'Published findings',sources:'Published source records',held:'Held role leads',coverage:'Source coverage gaps'};
const noRows:readonly AnalyticalRow[]=[];
const coverageOpenerKey='tradeEvidenceCoverageOpener';
let coverageSequence=0;
const publicContext=(route:Route,hash='')=>{
  const filters=evidenceRepositoryReceipt(hash);
  return {page:route.page,evidenceJurisdiction:route.jurisdiction||null,pageSearchApplied:!!route.q,
    ...filters};
};

export function CanonicalFindingRegister({release,route,visible,geography,scopedRows,exportHash}:Props&{scopedRows?:readonly AnalyticalRow[];exportHash?:string}){
  if(route.record)return null;
  return <AnalyticalTable wideMobileSort={route.page==='organization'} id="published-evidence" title="Published findings" exportHash={exportHash} rows={scopedRows??canonicalFindingRows(release,route,visible,geography)}
    columns={evidenceFindingColumns} facets={evidenceFindingFacets} scope={{cohort:'canonical',grain:'One row per published finding',
      releaseId:release.releaseId,context:publicContext(route,exportHash),
      limit:route.page==='evidence'?'Published evidence filters define the input. Table controls change only this table export, not the separate finding download.':
        'Page filters define the input. Table controls refine this view and its own export only; they do not change the legacy download or imply a product or entity count.'}}/>;
}

const separatedNumber=(count:number)=>count.toLocaleString('en-US');

function EvidenceCoverageOverview({release,visible,route,uid,repositoryFiltered}:Props&{uid:string;repositoryFiltered:boolean}){
  const linkedSourceIds=new Set(visible.map(row=>row.sourceId));
  const sources=release.sources.filter(source=>linkedSourceIds.has(source.id));
  const originals=sources.filter(source=>source.accessMethod==='original-bytes').length;
  const assessed=sourceCoverageGaps.filter(gap=>gap.recordsAssessed!==null).length;
  const scoped=repositoryFiltered||!!(route.q||route.jurisdiction);
  return <>
    <header className="evidence-workspace-title">
      <p>Stago Global Regulatory Intelligence</p>
      <h2 id={uid+'-workspace'}>Evidence, coverage &amp; reconciliation</h2>
      <p>See what public records support, how the sources were checked, and where evidence is still missing.</p>
    </header>
    <div className="evidence-coverage-layout">
      <section className="evidence-workspace-panel" aria-labelledby={uid+'-measured'}>
        <h3 id={uid+'-measured'}>Measured source coverage</h3>
        <p>{scoped?'Published counts follow your search, evidence jurisdiction, record dates and source access.':'Published counts use the verified release.'} Table filters only refine the repository below.</p>
        <dl className="evidence-coverage-cards">
          <div>
            <dt>Published findings</dt>
            <dd><strong>{separatedNumber(visible.length)}</strong><span>Distinct findings in view, not a count of products or operations.</span></dd>
          </div>
          <div>
            <dt id={uid+'-originals'}>Published sources with originals checked</dt>
            <dd><strong>{separatedNumber(originals)} <small>of {separatedNumber(sources.length)}</small></strong>
              {sources.length>0&&<progress aria-labelledby={uid+'-originals'} value={originals} max={sources.length}/>}
              <span>{sources.length===0?'No published sources match this scope.':originals===sources.length?'All contributing sources in this scope have checked originals.':'Other sources in view have reviewed first-party or official index evidence.'}</span>
            </dd>
          </div>
          <div>
            <dt id={uid+'-assessed'}>Fixed registry reviews with records assessed</dt>
            <dd><strong>{separatedNumber(assessed)} <small>of {separatedNumber(sourceCoverageGaps.length)}</small></strong>
              <progress aria-labelledby={uid+'-assessed'} value={assessed} max={sourceCoverageGaps.length}/>
              <span>Only the fixed reviews below. Not filtered and not a measure of market completeness.</span>
            </dd>
          </div>
        </dl>
      </section>
      <section className="evidence-workspace-panel" aria-labelledby={uid+'-gaps'}>
        <h3 id={uid+'-gaps'}>Remaining high-priority gaps</h3>
        <p>Fixed registry reviews. “Held” means the underlying records were not assessed, not that the registry contains no matches.</p>
        <ul className="evidence-gap-list">
          {sourceCoverageGaps.map(gap=><li key={gap.id}>
            <div><strong>{gap.jurisdiction}</strong><span className={gap.recordsAssessed===null?'evidence-gap-held':'evidence-gap-reviewed'}>{gap.recordsAssessed===null?'Held':'Reviewed'}</span></div>
            <p>{gap.recordsAssessed===null?gap.disposition:separatedNumber(gap.recordsAssessed)+' source rows checked; '+separatedNumber(gap.admitted)+' standalone matches admitted.'}</p>
            <p>{gap.reopen}</p>
          </li>)}
        </ul>
        <p>Open <strong>Source coverage gaps</strong> in the repository for the exact review and source locator.</p>
      </section>
    </div>
  </>;
}

export function EvidenceLibraryRegister({release,route,visible,selectedHash}:Props&{selectedHash:string}){
  const hash=selectedHash;
  const uid=useId();
  const focus=useRef<HTMLElement>(null);
  const mode=readEvidenceView(hash);
  const repositoryScope=readEvidenceRepositoryScope(hash);
  const jurisdictions=useMemo(()=>evidenceJurisdictionOptions(release.claims.map(c=>c.jurisdiction),'evidence','').published,[release]);
  const owner=evidenceCoverageOwner(hash,jurisdictions);
  const owningTable=mode==='published'||mode==='sources'?mode:owner;
  const publishedRows=useMemo(()=>owningTable==='published'?canonicalFindingRows(release,route,visible,'',hash):
    owningTable==='sources'?canonicalSourceRows(release,route,visible,hash):noRows,[owningTable,release,route,visible,hash]);
  const coverageJourney=useMemo(()=>{
    // A hash notification can arrive before the shared page scope updates.
    // Never derive a destination's applied facets from the previous page rows.
    const current=parseRoute(hash);
    return current.page===route.page&&current.q===route.q&&current.jurisdiction===route.jurisdiction&&current.record===route.record
      ?evidenceCoverageJourney(hash,jurisdictions,publishedRows):null;
  },[hash,jurisdictions,publishedRows,route]);
  const shortcut=useRef<HTMLAnchorElement>(null);
  const journeyOpener=useRef<{id:number;origin:string;coverage:string}|null>(null);
  const previousJourneyHash=useRef(hash);
  const rememberCoverageOpener=(event:MouseEvent<HTMLAnchorElement>)=>{
    if(coverageJourney?.action!=='inspect'||event.defaultPrevented||event.button!==0||
       event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||hash!==location.hash||
       event.currentTarget.hash!==coverageJourney.href)return;
    const id=++coverageSequence;
    try{
      // Mark only the actual source history entry. The anchor still performs
      // normal hash navigation, and the opaque marker contains no filters.
      history.replaceState({...history.state,[coverageOpenerKey]:id},'');
      journeyOpener.current={id,origin:hash,coverage:coverageJourney.href};
    }catch{} // The existing native link works if history metadata is blocked.
  };
  const journeyAction=coverageJourney?.action;
  useLayoutEffect(()=>{
    // Do not consume the previous hash while the page and analytical router
    // are catching up to one another and the shortcut is absent.
    if(hash!==location.hash||!journeyAction)return;
    const prior=previousJourneyHash.current;
    previousJourneyHash.current=hash;
    const opener=journeyOpener.current;
    if(opener&&journeyAction==='inspect'&&hash===opener.origin&&prior===opener.coverage&&
       history.state?.[coverageOpenerKey]===opener.id){
      shortcut.current?.focus();
    }
  },[hash,journeyAction]);
  const hrefFor=(view:EvidenceView,id='')=>evidenceViewHref(route,hash,view,id,coverageJourney);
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
  return <section className="evidence-workspace" aria-labelledby={uid+'-workspace'}>
    <EvidenceCoverageOverview release={release} route={route} visible={visible} uid={uid} repositoryFiltered={!repositoryScope||hasEvidenceRepositoryScope(repositoryScope)}/>
    <section className="evidence-analytics evidence-workspace-panel" aria-label="Evidence registers">
    <header className="evidence-repository-title">
      <h3>Evidence Repository</h3>
      <p>Open the exact supporting record in the app or download the table in view. Held leads and fixed source reviews are separate from published counts.</p>
    </header>
    <nav aria-label="Evidence register view">
      {evidenceViews.map(view=><a key={view} href={hrefFor(view)}
        aria-current={view===mode?'page':undefined}>{titles[view]}</a>)}
    </nav>
    {(!repositoryScope||mode==='published'||mode==='sources')&&<EvidenceRepositoryScopeControls scope={repositoryScope}/>}
    {coverageJourney&&<aside className="evidence-coverage-journey" aria-label="Evidence and coverage shortcut">
      <p id={uid+'-coverage-journey'} aria-live="polite">{coverageJourney.action==='inspect'
        ?'See the sources included in this fixed review, what was checked, and what still needs evidence. Your applied evidence filters are kept for your return; they do not filter the review.'
        :'These are fixed source reviews. Your applied evidence filters are still saved. Use the coverage table’s own filters to narrow the reviews.'}</p>
      <a ref={shortcut} href={coverageJourney.href} onClick={rememberCoverageOpener}
        aria-describedby={uid+'-coverage-journey'}>{coverageJourney.action==='inspect'
        ?'Check source coverage gaps'
        :coverageJourney.owner==='sources'?'Return to published source records':'Return to published findings'}</a>
    </aside>}
    {mode==='published'&&repositoryScope&&<CanonicalFindingRegister release={release} route={route} visible={visible} scopedRows={publishedRows} exportHash={selectedHash}/>}
    {mode==='sources'&&repositoryScope&&<AnalyticalTable id="evidence-sources" title="Published source records" exportHash={selectedHash} rows={publishedRows}
      columns={evidenceSourceColumns} facets={evidenceSourceFacets} scope={{cohort:'canonical',grain:'One row per source in the qualifying published findings',
        releaseId:release.releaseId,context:publicContext(route,hash),
        limit:'Linked finding counts follow the published repository filters before source-table filters. A source row opens one qualifying finding with in-app publisher, source location and provenance.'}}/>}
    {mode==='held'&&!cohort&&<p className="analytical-empty">This fixed six-lead review cannot be filtered by evidence jurisdiction or page search. Clear those page filters to inspect its supporting observations; no count is inferred for your selection.</p>}
    {mode==='held'&&cohort&&<AnalyticalTable id="evidence-held" title="Held role leads" rows={heldEvidenceRows(route)} columns={heldColumns}
      scope={{cohort:'candidate',grain:'One row per reviewed role lead',releaseId:release.releaseId,
        context:{page:'evidence',reviewedOn:cohort.reviewedOn},
        limit:'These source checks did not qualify as external partners. They are not part of published findings, confirmed partner counts or the legacy download. The review is not exhaustive.'}}/>}
    {mode==='coverage'&&<AnalyticalTable id="evidence-coverage-gaps" title="Source coverage gaps"
      rows={sourceCoverageGapRows(id=>hrefFor('coverage',id))}
      columns={coverageColumns} facets={evidenceCoverageFacets} scope={{cohort:'supporting',grain:'One row per reviewed administrative register cohort',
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
      <p><a href={hrefFor('coverage')}>Close source coverage review</a></p>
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
      <p><a href={hrefFor('held')}>Close role lead details</a> · <a href={partnerLeadReceiptHref} target="_blank" rel="noreferrer">Review cohort receipt (new tab)</a></p>
    </article>}
    </section>
  </section>;
}
function accessLabelsForLead(access:string){
  return access==='original-bytes'?'Original verified':access==='official-index'?'Official index only':'Reviewed first-party record';
}
