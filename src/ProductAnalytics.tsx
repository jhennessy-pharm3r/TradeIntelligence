import {HemoSonicsFederalAwards} from './organization-procurement/HemoSonicsFederalAwards';
import {UsStagoNamedAwards} from './organization-procurement/UsStagoNamedAwards';
import {Product360} from './Product360';
import {useEffect,useMemo,useRef,type ReactNode} from 'react';
import {routeHref,type Claim,type Release,type Route} from './model';
import {analyticalFacets,analyticalSelection,parseAnalysisView,type AnalyticalColumn,
  type AnalyticalFacet,type AnalyticalRow} from './analytics/analytical-table';
import {AnalyticalTable,useAnalyticalHash} from './analytics/AnalyticalTable';
import {productAnalytics,type ProductObservation,type ProductObservationKind} from './product-analytics';
import './product-analytics.css';
import {StagoCatalogueCoverage} from './StagoCatalogueCoverage';
import {recoveredApplicationCount} from './stago-application-gap';
import identityCoverage from './stago-product-identity-coverage.runtime.json' with {type:'json'};

type Props={release:Release;route:Route;renderLink?:(claim:Claim,label?:string)=>ReactNode};
const cohortKey='at-products-cohort', observationKey='at-products-observation';
const tableId=(kind:ProductObservationKind)=>'product-'+kind;
const params=(hash:string)=>new URLSearchParams(hash.split('?',2)[1]);
function exactSupportingLocator(hash:string,inputs:URLSearchParams){
  const cohort=inputs.get(cohortKey), observation=inputs.get(observationKey);
  if(!cohort||!observation)return;
  // The existing view scope picks what to show. Read the full query only as
  // a guard: it can invalidate a truncated or competing locator, not open one.
  const full=new URLSearchParams(hash.slice(hash.indexOf('?')));
  if(full.getAll(cohortKey).length!==1||full.get(cohortKey)!==cohort||
     full.getAll(observationKey).length!==1||full.get(observationKey)!==observation)return;
  return {cohort,observation};
}
function patchHash(hash:string,values:Record<string,string>){
  const query=params(hash);
  for(const [key,value] of Object.entries(values))value?query.set(key,value):query.delete(key);
  return hash.split('?',2)[0]+(query.size?'?'+query.toString():'');
}
function recordsForTable(rows:readonly ProductObservation[],route:Route,kind:ProductObservationKind):AnalyticalRow[]{
  return rows.map(r=>({
    id:r.id,
    cells:{title:r.title,identifier:r.sourceIdentifier,edition_or_model:r.identityContext,
      catalogue:r.catalogueNumberAsFiled,party:r.asFiledParty,party_role:r.asFiledRole,
      jurisdiction:r.evidenceJurisdiction,date:r.eventDate,date_type:r.eventDateRole,
      publisher:r.publisher,capture:r.captureDate,locator:r.locator},
    detail:r.canonicalClaimId?
      {href:patchHash(r.detailHref,{[cohortKey]:kind}),label:'Open evidence for '+r.sourceIdentifier+(r.kind==='catalogue'&&r.identityContext?' · '+r.identityContext:''),
        openerKey:'product-analytics:'+r.canonicalClaimId}:
      {href:patchHash(routeHref(route),{[cohortKey]:kind,[observationKey]:r.id}),
        label:'Read source details for '+r.sourceIdentifier},
  }));
}

function columnsForTable(kind:ProductObservationKind):AnalyticalColumn[]{
  const columns:AnalyticalColumn[]=[
    {key:'title',label:'Printed label',primary:true},
    {key:'identifier',label:kind==='catalogue'?'Exact REF':kind.includes('di')?'Primary DI':
      kind==='decision'||kind==='supporting-decision'?'510(k) number':kind==='denovo'?'De Novo number':'Register identifier'},
  ];
  if(kind==='catalogue'||kind.includes('di')||kind==='decision'||kind==='supporting-decision'||kind==='denovo')columns.push({
    key:'edition_or_model',label:kind==='catalogue'?'Publication edition':kind.includes('di')?'Model as filed':'FDA code',
    defaultVisible:kind!=='decision'
  });
  if(kind.includes('di'))columns.push({key:'catalogue',label:'Catalogue number as filed',defaultVisible:false});
  if(kind!=='catalogue')columns.push({key:'party',label:kind==='canada'?'Name from MDALL company record':'Party as filed'},
    {key:'party_role',label:'Reported role',defaultVisible:false},
    {key:'date',label:kind.includes('di')?'Device publication':kind==='decision'||kind==='supporting-decision'||kind==='denovo'?'FDA decision':kind==='canada'?'Device added':kind==='brazil'?'Registration publication':kind==='italy'?'Initial notification':'Licence issue'},{key:'date_type',label:'Date denotes',defaultVisible:false});
  columns.push({key:'jurisdiction',label:'Issuer jurisdiction',defaultVisible:false},
    {key:'publisher',label:'Publisher',defaultVisible:kind==='catalogue'},
    {key:'capture',label:'Retrieved date',defaultVisible:false},{key:'locator',label:'Original locator',defaultVisible:false});
  return columns;
}
function facetsForTable(kind:ProductObservationKind):AnalyticalFacet[]{
  if(kind==='catalogue')return [{key:'edition_or_model',label:'Publication edition'}];
  return [{key:'party',label:kind==='canada'?'Name from MDALL company record':'Party as filed'}];
}

export function ProductAnalytics({release,route}:Props){
  const hash=useAnalyticalHash(), routeHash=routeHref(route);
  const inputs=params(hash);
  const {page,q,jurisdiction,record}=route;
  // Table hashes may change without changing the addressable evidence scope.
  const {view,prepared}=useMemo(()=>{
    const evidenceRoute={page,q,jurisdiction,record};
    const view=productAnalytics(release,evidenceRoute);
    const prepared=(view?.cohorts??[]).map(cohort=>{
      const rows=recordsForTable(cohort.rows,evidenceRoute,cohort.id);
      const columns=columnsForTable(cohort.id),facets=facetsForTable(cohort.id);
      return {cohort,table:{rows,columns,facets},options:analyticalFacets(rows,facets)};
    });
    return {view,prepared};
  },[release,page,q,jurisdiction,record]);
  const cohorts=prepared.map(({cohort,table,options})=>{
    const {rows,columns}=table;
    const tableView=parseAnalysisView(hash,tableId(cohort.id),columns,options);
    const filtered=analyticalSelection(rows,columns,tableView).filtered;
    return {...cohort,table,filtered,ids:new Set(filtered.map(r=>r.id))};
  });
  const selected=inputs.get(cohortKey);
  const active=cohorts.find(c=>c.id===selected)??cohorts.find(c=>c.filtered.length>0)??cohorts[0];
  const catalogue=cohorts.find(c=>c.id==='catalogue');
  const exactRefs=new Set(catalogue?.filtered.map(r=>r.cells.identifier)).size;
  const locator=exactSupportingLocator(hash,inputs);
  const observation=locator?.cohort===active?.id?locator?.observation:undefined;
  const detail=observation?active?.rows.find(r=>r.cohort==='supporting'&&r.id===observation&&active.ids.has(r.id)):undefined;
  // Old CSV/JSON links from the supporting Canada table land on the exact promoted pair.
  // No redirects for unknown or filtered-out rows or any other register.
  const legacyCanada=observation&&active?.id==='canada'
    ?active.rows.find(r=>r.kind==='canada'&&r.cohort==='canonical'&&active.ids.has(r.id)&&'mdall:'+r.sourceIdentifier===observation)
    :undefined;
  useEffect(()=>{
    if(legacyCanada&&hash===location.hash&&legacyCanada.detailHref!==hash)location.replace(legacyCanada.detailHref);
  },[legacyCanada?.detailHref,hash]);
  const detailNode=useRef<HTMLElement>(null);
  const anchorById=useRef<string|null>(null);
  useEffect(()=>{
    if(detail){detailNode.current?.focus();anchorById.current=detail.id;}
    else if(anchorById.current){
      const id=anchorById.current;
      const row=Array.from(document.querySelectorAll('[data-analytical-row]')).find(node=>node.getAttribute('data-analytical-row')===id);
      row?.querySelector('a')?.focus();
      anchorById.current=null;
    }
  },[detail?.id]);
  if(!view)return null;
  const choose=(kind:ProductObservationKind)=>{
    const next=patchHash(hash||routeHash,{[cohortKey]:kind,[observationKey]:''});
    if(next!==hash)window.location.hash=next;
  };
  const decision=cohorts.find(c=>c.id==='decision');
  const docs=decision?view.documentContext.auditedDecisionReferences.filter(id=>decision.filtered.some(row=>row.cells.identifier===id)).length:0;
  const tableTitle=active?active.title+' register':'Selected cohort';
  const observationById=new Map(active?.rows.map(row=>[row.id,row]));
  const preview=active?.filtered.slice(0,5).flatMap(row=>{
    const record=observationById.get(row.id);
    return record&&row.detail?[{record,sourceHref:row.detail.href}]:[];
  })??[];
  return <><Product360 release={release} route={route} preview={preview} cohortId={active?.id} cohortTitle={active?.title} registerTarget="product-analytics-title"/><UsStagoNamedAwards route={route}/><HemoSonicsFederalAwards route={route}/><section className="product-analytics" aria-labelledby="product-analytics-title">
    <header>
      <p className="kicker">PRODUCT COVERAGE</p>
      <h2 id="product-analytics-title" tabIndex={-1}>Product identity and registration evidence</h2>
      <p>Choose a source cohort to inspect its records. Selected public records, not a product census. Identification does not establish material composition.</p>
    </header>
    {!route.q&&(!route.jurisdiction||route.jurisdiction==='US')&&<details className="product-analytics-note"><summary>U.S. source inventory reconciliation</summary><p><strong>{identityCoverage.counts.udiCanonical+identityCoverage.counts.udiSupporting} of {identityCoverage.counts.udiSourcePairs} exact DI and public record-key pairs</strong> have verified reader matches; {identityCoverage.counts.udiHeld} are not in the verified reader set. The separate decision inventory has {identityCoverage.counts.decisionCanonical510k+identityCoverage.counts.decisionSupporting510k} matched 510(k) records and {identityCoverage.counts.decisionSupportingDeNovo} matched De Novo record. That original decision-source baseline excludes {recoveredApplicationCount} additional archive decisions recovered through exact listing references. Fixed pinned source coverage, not a filtered company product count.</p><p>Decision pathways, canonical evidence and supporting records remain separate. No material, ownership, current authorization or product-to-UDI relationship is established by these counts.</p></details>}
    <StagoCatalogueCoverage route={route}/>
    {catalogue&&<p><strong>{exactRefs} exact catalogue reference{exactRefs===1?'':'s'}</strong> across {catalogue.filtered.length} edition observation{catalogue.filtered.length===1?'':'s'} in view. A REF shown in multiple editions is counted once in the reference total, but each source edition remains visible.</p>}
    <div className="product-analytics-note">Each bar compares matching selected rows with that cohort’s reviewed total. Unlike counts are not added together.</div>
    {cohorts.length>0?<ul className="product-analytics-cohorts" aria-label="Product evidence cohorts">
      {cohorts.map(c=>{
        const count=c.filtered.length;
        return <li key={c.id} data-cohort={c.cohort}>
          <button type="button" aria-pressed={active?.id===c.id} onClick={()=>choose(c.id)}>
            <span><strong>{c.title}</strong></span>
            <small>{c.cohort==='canonical'?'Published evidence':'Supporting observations'}</small>
            <span><strong>{count}</strong> of {c.reviewed} reviewed rows</span>
            <span className="product-analytics-bar" aria-hidden="true"><span style={{width:(c.reviewed?count/c.reviewed*100:0)+'%'}}/></span>
          </button>
        </li>;
      })}
    </ul>:<p className="empty">No selected analytical cohort is indexed for this evidence jurisdiction. This is not evidence that products are absent.</p>}
    {active&&<div className="product-analytics-focus" key={active.id}>
      <AnalyticalTable id={tableId(active.id)} title={tableTitle} {...active.table}
        scope={{cohort:active.cohort,grain:active.grain,releaseId:release.releaseId,
          context:{evidenceJurisdiction:route.jurisdiction||null,reviewedRows:active.reviewed},
          limit:active.limits}}/>
      {detail&&<article ref={detailNode} tabIndex={-1} className="product-analytics-detail" aria-labelledby="analytics-product-detail">
        <p className="kicker">SUPPORTING SOURCE DETAIL</p><h3 id="analytics-product-detail">{detail.title}</h3>
        <dl><dt>Exact source identifier</dt><dd>{detail.sourceIdentifier}</dd>
          <dt>Publisher</dt><dd>{detail.publisher}</dd>
          <dt>Evidence jurisdiction</dt><dd>{detail.evidenceJurisdiction}</dd>
          <dt>Original locator</dt><dd>{detail.locator}</dd>
          <dt>Source retrieved</dt><dd><time dateTime={detail.captureDate}>{detail.captureDate}</time></dd>
          <dt>{detail.eventDateRole??'Record date'}</dt><dd>{detail.eventDate??'Not reported'}</dd>
          {detail.asFiledRole&&<><dt>{detail.asFiledRole}</dt><dd>{detail.asFiledParty??'Not reported'}</dd></>}
        </dl>
        {detail.manufacturerReportedInstrumentWitness&&<p>Instrument scope is supported by an FDA-hosted manufacturer report with the same exact DI. The AccessGUDID catalogue field remains explicitly null. See the full source reader for both receipts.</p>}
        <p>{active.limits}</p>
        <a href={detail.detailHref}>Open the full country reader for this identifier</a>
        <a href={patchHash(hash,{[observationKey]:''})}>Close supporting detail</a>
      </article>}
    </div>}
    <details className="product-analytics-context">
      <summary>Document coverage and identity limits</summary>
      {decision&&<p><strong>{docs} FDA administrative document audits</strong> linked to {decision.filtered.length} historical instrument decision{decision.filtered.length===1?'':'s'} in view. Original audits are not additional decisions, and missing documents have not been assumed absent.</p>}
      {view.documentContext.showSds?<p><strong>{view.documentContext.sdsIndexFiles} SDS indexes</strong>; {view.documentContext.sdsPointers} pointer rows across {view.documentContext.sdsRefStrings} distinct strings, with <strong>{view.documentContext.sdsOriginals} individual SDS originals verified</strong> in this separate check on {view.documentContext.sdsCheckedOn}. No material or composition determination follows.</p>:
        <p>The separate SDS index check does not support searching by product or evidence jurisdiction here.</p>}
      <p>Only a reviewed ordinary-equipment and software slice is plotted. Unverified associations, other records and restricted content are not charted. A shared trade name is not a family, model, material or legal entity match across regulators. No coverage of complete company inventory or any current authorization is claimed.</p>
    </details>
  </section></>;
}
