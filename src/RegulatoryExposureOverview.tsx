import {useId,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import type {Release} from './model';
import {regulatorySourceRows} from './regulatory-source-register-data';
import {coverage,jurisdictions,sourceReceiptUrl,type SourceRow} from './regulatory-source-register';
import {coverageFamilyMatrix,exposureSummary,filterExposureSources,regulatoryFamilies,sourceFamilies,exposureInvestigationExport,exposureInvestigationCsv,latestReviewedSources} from './regulatory-exposure-overview';
import {materialRegisterHrefForRef} from './material-evidence';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {publicWorkspaceUrl} from './public-workspaces';
import {reagentRoles,reagentRows,type ReagentEvidenceRow} from './material-assessment/fda-reagent-evidence';
import {assessmentJurisdictionOptions,readAssessmentJurisdiction,resetAssessmentJurisdictionHref,selectAssessmentJurisdictionHref} from './assessment-jurisdiction-scope';
import {UsDeviceImportAlert} from './UsDeviceImportAlert';
import './regulatory-exposure-overview.css';

type Panel='materials'|'sources'|'gaps'|'assessments'|'updates';
const materialSelectionKey='at-rex-material';
const materialViewKey='at-rex-view';
// Keep the exact FDA family grain. Similar names, later modifications, and
// catalogue identifiers do not establish the same product or material.
const historicalFamily=reagentRows.filter(row=>row.decision_id==='K111822'&&row.product_family==='STA Liquid Anti-Xa');
const historicalKey=(row:ReagentEvidenceRow)=>'historical-'+row.id;
const parseMaterialQuery=(hash:string)=>{
  const parts=hash.split('?');
  return parts[0]==='#/regulation'&&parts.length<=2 ? new URLSearchParams(parts[1]) : null;
};
const materialHref=(hash:string,key:string,source=false)=>{
  const query=parseMaterialQuery(hash);
  if(!query)return undefined;
  query.set(materialSelectionKey,key);
  if(source)query.set(materialViewKey,'source');else query.delete(materialViewKey);
  return '#/regulation?'+query;
};
const readMaterialSelection=(hash:string)=>{
  const query=parseMaterialQuery(hash),ids=query?.getAll(materialSelectionKey)??[],views=query?.getAll(materialViewKey)??[];
  if(ids.length!==1||views.length>1||views.length===1&&views[0]!=='source')return {id:'',source:false};
  if(historicalFamily.some(row=>historicalKey(row)===ids[0]))return {id:ids[0],source:views.length===1};
  return {id:!views.length&&/^\d{5}-(plastic|steel)$/.test(ids[0])?ids[0]:'',source:false};
};
const assessmentOptions=assessmentJurisdictionOptions();
const familyLabel=(id:string)=>regulatoryFamilies.find(f=>f[0]===id)?.[1]??'Other source context';
const desc=(row:SourceRow)=>sourceFamilies(row).map(familyLabel).join(' · ')||'Other source context';
function SourceList({rows}:{rows:readonly SourceRow[]}){
  if(!rows.length)return <p className="rex-empty">No qualifying source slice in this filter. This is a coverage gap, not evidence that no requirement exists.</p>;
  return <div className="rex-source-list">{rows.map(r=><details key={r.id} className="rex-source-record">
    <summary><span><strong>{r.title}</strong><small>{jurisdictions[r.jurisdiction]} · {r.authority}</small></span><span className={'rex-state rex-'+r.coverage}>{coverage[r.coverage]}</span></summary>
    <dl><dt>Regulatory context</dt><dd>{desc(r)}</dd><dt>Reviewed scope</dt><dd>{r.scope}</dd><dt>Source grain</dt><dd>{r.grain}</dd>
      <dt>Source identifier / locator</dt><dd>{r.identifiers} · {r.locator}</dd><dt>Publication / review date</dt><dd>{r.edition??'Not established'} · {r.reviewedOn??'Review date not established'}. {r.editionMeans}</dd>
      <dt>Effective interval</dt><dd>{r.effectiveFrom??'Not established'} – {r.effectiveThrough??'Not established'}</dd>
      <dt>Review priority</dt><dd>{r.priority} · evidence research, not a risk ranking</dd><dt>Open gap</dt><dd>{r.gap}</dd><dt>Reuse scope</dt><dd>{r.rights}</dd><dt>Next review</dt><dd>{r.next}</dd></dl>
    <a href={r.source} target="_blank" rel="noreferrer">Official source (new tab)</a>{' · '}<a href={sourceReceiptUrl(r.receipt)} target="_blank" rel="noreferrer">Project review receipt (new tab)</a>
  </details>)}</div>;
}
export function RegulatoryExposureOverview({release,relatedWorkspaces,scopedMaterials}:{release:Release;relatedWorkspaces?:ReactNode;scopedMaterials?:ReactNode}){
  const id=useId(),panelHeading=useRef<HTMLHeadingElement>(null),assessmentLeadsHeading=useRef<HTMLHeadingElement>(null);
  const materialHeading=useRef<HTMLHeadingElement>(null),sourceOpener=useRef<HTMLAnchorElement>(null);
  const currentHash=useAnalyticalHash(),{id:materialId,source:sourceView}=readMaterialSelection(currentHash);
  const assessmentScope=readAssessmentJurisdiction(currentHash);
  const assessmentCode=assessmentScope?.status==='exact'?assessmentScope.jurisdiction:'';
  const assessmentLabel=assessmentCode?jurisdictions[assessmentCode]:'';
  const assessmentLeads=useMemo(()=>assessmentCode?filterExposureSources(regulatorySourceRows,assessmentCode,'','',false):[],[assessmentCode]);
  const blockedAssessment=assessmentScope?.status==='blocked';
  const resetAssessment=blockedAssessment?resetAssessmentJurisdictionHref(currentHash):null;
  const setAssessmentJurisdiction=(value:string)=>{
    // Read the actual URL so a change cannot revive a stale prior selection.
    const current=window.location.hash;
    const target=value?selectAssessmentJurisdictionHref(current,value):resetAssessmentJurisdictionHref(current);
    if(target&&current!==target)window.location.hash=target;
  };
  const previousSource=useRef<{materialId:string;sourceView:boolean}|null>(null);
  const requestedMaterial=useRef<string|null>(null);
  useLayoutEffect(()=>{
    const previous=previousSource.current;
    previousSource.current={materialId,sourceView};
    if(requestedMaterial.current===currentHash&&materialId&&!sourceView){
      requestedMaterial.current=null;materialHeading.current?.focus();
    }else if(sourceView&&!previous?.sourceView)materialHeading.current?.focus();
    else if(previous?.sourceView&&previous.materialId===materialId&&!sourceView)sourceOpener.current?.focus();
    // Do not leave a delayed focus task that can steal the next keyboard action.
    if(requestedMaterial.current!==null&&requestedMaterial.current!==currentHash)requestedMaterial.current=null;
  },[currentHash,materialId,sourceView]);
  const [panel,setPanel]=useState<Panel>('gaps'),[jurisdiction,setJurisdiction]=useState(''),[family,setFamily]=useState(''),[status,setStatus]=useState('gap'),[priority,setPriority]=useState(false);
  const summary=useMemo(()=>exposureSummary(release,regulatorySourceRows),[release]);
  const selectedMaterial=summary.hardware.find(row=>row.id===materialId);
  const selectedHistorical=historicalFamily.find(row=>historicalKey(row)===materialId);
  const analyteComparisons=selectedHistorical?historicalFamily.filter(row=>row.association_role==='analyte'&&row.id!==selectedHistorical.id):[];
  const selectMaterial=(key:string)=>{
    if(!summary.hardware.some(row=>row.id===key)&&!historicalFamily.some(row=>historicalKey(row)===key))return;
    const hash=materialHref(window.location.hash,key);
    if(!hash)return;
    if(hash===window.location.hash){materialHeading.current?.focus();return;}
    requestedMaterial.current=hash;
    const url=new URL(window.location.href);
    url.hash=hash;
    const oldURL=window.location.href;
    window.history.replaceState(window.history.state,'',url);
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:url.href}));
  };
  const scoped=useMemo(()=>filterExposureSources(regulatorySourceRows,jurisdiction,family,status,priority),[jurisdiction,family,status,priority]);
  const downloadQueue=(format:'json'|'csv')=>{
    const filter={jurisdiction,family,status,priorityOnly:priority};
    const data=exposureInvestigationExport(regulatorySourceRows,release.releaseId,filter);
    if(!data||!data.row_count)return;
    const body=format==='json'?JSON.stringify(data,null,2)+'\n':exposureInvestigationCsv(regulatorySourceRows,release.releaseId,filter);
    if(body===null)return;
    const url=URL.createObjectURL(new Blob([body],{type:format==='json'?'application/json':'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='public-regulatory-investigation-queue.'+format;
    document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),5000);
  };
  const matrix=useMemo(()=>coverageFamilyMatrix(filterExposureSources(regulatorySourceRows,jurisdiction,'','',false)),[jurisdiction]);
  const latest=useMemo(()=>latestReviewedSources(regulatorySourceRows,jurisdiction),[jurisdiction]);
  const open=(next:Panel,opts:{family?:string;status?:string;priority?:boolean;resetJurisdiction?:boolean}={})=>{
    setPanel(next);if(opts.resetJurisdiction)setJurisdiction('');setFamily(opts.family??'');setStatus(opts.status??'');setPriority(!!opts.priority);
    requestAnimationFrame(()=>panelHeading.current?.focus());
  };
  const metrics=[
    {value:summary.historical.observations,label:'Historical reagent material observations',note:summary.historical.families+' named reagent families; not current formulations',action:()=>open('materials')},
    {value:summary.refs,label:'Exact accessory references',note:summary.hardware.length+' indexed material/component observations',action:()=>open('materials')},
    {value:summary.jurisdictions,label:'Source jurisdictions',note:regulatorySourceRows.length+' selected source slices',action:()=>open('sources',{resetJurisdiction:true})},
    {value:summary.families+'/'+regulatoryFamilies.length,label:'Families with source context',note:'Includes authority pointers, not assessed controls',action:()=>open('sources',{resetJurisdiction:true})},
    {value:summary.gaps.length,label:'Source slices with open access/readiness gaps',note:'Not a count of legal obligations',action:()=>open('gaps',{status:'gap',resetJurisdiction:true})},
    {value:'Not assessed',label:'Product-specific regulatory exposure',note:'No admitted material-to-rule assessment cohort',action:()=>open('assessments')},
  ];
  const title=panel==='materials'?'Documented material evidence':panel==='assessments'?'Assessment readiness':panel==='updates'?'Latest recorded source reviews':panel==='gaps'?'Priority investigations and source gaps':'Regulatory source slices';
  return <section className="rex" aria-labelledby={id+'title'}>
    <h2 className="rex-sr-only" id={id+'title'}>Regulatory exposure overview</h2>
    {scopedMaterials??<div className="rex-material-first">
      <section className="rex-work-card" aria-labelledby={id+'materials-register'}>
        <header><h3 id={id+'materials-register'}>Material investigation register</h3>
          <p>Compare historical reagent observations with indexed evidence for {summary.refs} exact accessory references. Neither shows a current formulation.</p>
        </header>
        {!!historicalFamily.length&&<section className="rex-historical-family" aria-label="Historical reagent observations">
          <h4>{historicalFamily[0].product_family}</h4>
          <p>FDA review {historicalFamily[0].decision_id} · Historical product family, not an exact current variant.</p>
          <ul>{historicalFamily.map(row=><li key={row.id}><button type="button" aria-pressed={historicalKey(row)===materialId}
            onClick={()=>selectMaterial(historicalKey(row))}><strong>{row.material_name}{row.alias&&' ('+row.alias+')'}</strong><small>{reagentRoles[row.association_role]}</small></button></li>)}</ul>
        </section>}
        <div className="rex-work-table"><table>
          <caption>Stago accessory material evidence · indexed, not original bytes</caption>
          <thead><tr><th scope="col">Material / part</th><th scope="col">Product reference</th><th scope="col">Supporting evidence</th></tr></thead>
          <tbody>{summary.hardware.map(row=><tr key={row.id} data-selected={row.id===materialId}>
            <td><button type="button" aria-label={`Select ${row.cells.material} · ${row.cells.component} · REF ${row.cells.ref}`} aria-pressed={row.id===materialId} onClick={()=>selectMaterial(row.id)}><strong>{row.cells.material}</strong><span>{row.cells.component}</span><span className="rex-sr-only"> · REF {row.cells.ref}</span></button></td>
            <td><strong>REF {row.cells.ref}</strong><small>{row.cells.product}</small></td>
            <td>{row.detail&&<a href={row.detail.href}>Open exact product evidence</a>}<small>{row.cells.locator}</small>{summary.hardware.find(item=>item.cells.ref===row.cells.ref)===row&&typeof row.cells.ref==='string'&&materialRegisterHrefForRef(row.cells.ref)&&
            <a className="rex-evidence-path" href={materialRegisterHrefForRef(row.cells.ref)}>Investigate REF {row.cells.ref} readiness</a>}</td>
          </tr>)}</tbody>
        </table></div>
        {!summary.hardware.length&&<p className="rex-work-copy">No eligible indexed accessory observations in this release.</p>}
        <p className="rex-work-copy">More historical product families are reviewed separately. <button className="rex-textbutton" type="button" onClick={()=>open('materials')}>Review historical evidence coverage</button></p>
      </section>
      <section className="rex-work-card rex-investigation-detail" aria-labelledby={id+'materials-detail'}>
        <header><h3 id={id+'materials-detail'} ref={materialHeading} tabIndex={-1}>
          {selectedHistorical?sourceView?'FDA review '+selectedHistorical.decision_id+' · '+selectedHistorical.source_locator.split(' · ')[0]:
            selectedHistorical.material_name+' · '+selectedHistorical.product_family:
            selectedMaterial?selectedMaterial.cells.material+' · REF '+selectedMaterial.cells.ref:'Select a material observation'}
        </h3>
          <p>{sourceView?'Read the exact source and what it supports.':'Start from the documented observation, then check which facts are missing before assessing a requirement.'}</p>
        </header>
        <div className="rex-work-copy">
          <span className="rex-state rex-assessment-state">Applicability not assessed</span>
          {selectedHistorical?<>
            <dl><dt>Historical product family</dt><dd>{selectedHistorical.product_family}</dd>
              <dt>Material as named</dt><dd>{selectedHistorical.material_name}{selectedHistorical.alias&&' ('+selectedHistorical.alias+')'}</dd>
              <dt>Documented role</dt><dd>{reagentRoles[selectedHistorical.association_role]}</dd>
              <dt>Source locator</dt><dd>{selectedHistorical.decision_id} · {selectedHistorical.source_locator}</dd>
              {sourceView?<><dt>Publisher</dt><dd>{selectedHistorical.source_publisher}</dd>
                <dt>FDA decision date</dt><dd><time dateTime={selectedHistorical.decision_date}>{selectedHistorical.decision_date}</time> (not an effective date)</dd>
                <dt>Source verification</dt><dd>Original FDA PDF and page locator independently checked.</dd></>:null}
              <dt>Still unknown</dt><dd>{selectedHistorical.limit}</dd></dl>
            {sourceView?<div className="rex-historical-actions">
              <a className="rex-primary" href={selectedHistorical.source_url} target="_blank" rel="noreferrer">Open FDA review page (new tab)</a>
              <a href={selectedHistorical.register_url} target="_blank" rel="noreferrer">Open FDA decision record (new tab)</a>
              <a href={materialHref(currentHash,materialId)}>Return to material observation</a>
            </div>:<><a ref={sourceOpener} className="rex-primary" href={materialHref(currentHash,materialId,true)}>
              Read FDA review {selectedHistorical.decision_id} · {selectedHistorical.source_locator.split(' · ')[0]}
            </a>
              {!!analyteComparisons.length&&<p className="rex-source-control-note"><strong>Measured, not ingredients:</strong>{' '}
                {analyteComparisons.map(row=>row.alias??row.material_name).join(' and ')} {analyteComparisons.length===1?'is an analyte':'are analytes'} in this historical assay.</p>}
            </>}
          </>:selectedMaterial?<dl><dt>Product as named</dt><dd>{selectedMaterial.cells.product}</dd>
            <dt>Part described</dt><dd>{selectedMaterial.cells.component}</dd>
            <dt>Source locator</dt><dd>{selectedMaterial.cells.locator}</dd>
            <dt>Still unknown</dt><dd>Material grade, document revision and applicability to a proposed activity.</dd></dl>
            :<p>Source evidence can identify a historical material or part, but does not establish a current formulation, shipment or legal obligation.</p>}
          {selectedMaterial&&typeof selectedMaterial.cells.ref==='string'&&materialRegisterHrefForRef(selectedMaterial.cells.ref)&&<a className="rex-primary" rel="noreferrer" href={materialRegisterHrefForRef(selectedMaterial.cells.ref)}>Browse readiness options for REF {selectedMaterial.cells.ref}</a>}
          {!sourceView&&<button className="rex-textbutton" type="button" onClick={()=>open('assessments')}>See what’s needed for an assessment</button>}
          <p className="rex-scope-note">Source jurisdiction below filters official records, not the material observations above or the jurisdiction of an assessment.</p>
        </div>
      </section>
    </div>}
    {relatedWorkspaces}
    <div className="rex-heading rex-work-intro">
      <p>Trace documented material roles to supporting evidence and the next information needed.</p>
      <a className="rex-primary" rel="noreferrer" href={publicWorkspaceUrl(window.location.href,'material-assessment')}>Open assessment workspace</a></div>
    {!!assessmentScope&&<section className="rex-assessment-scope" aria-label="Assessment jurisdiction research">
      <label><span id={id+'assessment-label'}>Assessment jurisdiction (research only)</span>
        <select value={assessmentCode} disabled={blockedAssessment} aria-labelledby={id+'assessment-label'} aria-describedby={id+'assessment-limits'}
          onChange={e=>setAssessmentJurisdiction(e.currentTarget.value)}>
          <option value="">No assessment jurisdiction selected</option>
          {assessmentOptions.map(option=><option key={option.code} value={option.code}>{option.label}</option>)}
        </select>
      </label>
      <div>
        <p id={id+'assessment-limits'} aria-live="polite"><strong>Applicability not assessed.</strong>{assessmentLabel?
          ' '+assessmentLabel+' · '+assessmentLeads.length+' reviewed public source '+(assessmentLeads.length===1?'lead.':'leads.'):
          ' This is a research location, not a finding about the company or a source filter.'}</p>
        {!!assessmentLabel&&assessmentLeads.length>0&&<button className="rex-textbutton" type="button"
          onClick={()=>assessmentLeadsHeading.current?.focus()}>Review {assessmentLabel} research leads</button>}
        {blockedAssessment&&<p role="alert">The assessment jurisdiction in this address is invalid or conflicting. No assessment research leads are shown.
          {resetAssessment&&<> <a href={resetAssessment}>Reset assessment jurisdiction</a>.</>}</p>}
      </div>
    </section>}
    {!!assessmentLabel&&<section className="rex-card rex-assessment-leads" aria-labelledby={id+'assessment-leads'}>
      <h3 id={id+'assessment-leads'} ref={assessmentLeadsHeading} tabIndex={-1}>Research leads for {assessmentLabel}</h3>
      <p><strong>Applicability not assessed.</strong> These publisher records are research starting points. No record here establishes a Stago-specific requirement, approval or noncompliance.</p>
      <SourceList rows={assessmentLeads}/>
    </section>}
    {scopedMaterials?<p className="rex-scope-note">Regulatory source coverage below is separate research context. It is not narrowed by the company, product or material selection and does not establish a requirement.</p>:
      <div className="rex-metrics">{metrics.map(m=><button type="button" key={m.label} onClick={m.action}><strong>{m.value}</strong><span>{m.label}</span><small>{m.note}</small></button>)}</div>}
    <div className="rex-grid"><div className="rex-card"><div className="rex-heading"><div><h3>Coverage across regulatory families</h3><p>Source slices only · families can overlap. The matrix follows source jurisdiction; family, coverage and P0 filters narrow the investigation list below. Dashboard KPIs describe all reviewed jurisdictions.</p></div>
      <label><span id={id+'source-jurisdiction-label'}>Source jurisdiction</span><select aria-labelledby={id+'source-jurisdiction-label'} value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)}><option value="">All reviewed jurisdictions</option>{[...new Set(regulatorySourceRows.map(r=>r.jurisdiction))].sort().map(j=><option key={j} value={j}>{jurisdictions[j]}</option>)}</select></label></div>
      <div className="rex-family-list">{matrix.map(row=><button type="button" key={row.id} onClick={()=>open('sources',{family:row.id})} aria-label={row.label+': '+row.rows.length+' source slices'}>
        <span>{row.label}</span><span className="rex-bar" aria-hidden="true">{row.rows.length>0&&<><i style={{width:(row.counts.replayed/row.rows.length*100)+'%'}}/><b style={{width:((row.rows.length-row.counts.replayed)/row.rows.length*100)+'%'}}/></>}</span><strong>{row.rows.length}</strong></button>)}</div>
      <p className="rex-note"><i className="rex-dot"/> Original checked, bounded <i className="rex-dot rex-dot-gap"/> Other status · no inference of applicability</p></div>
      <div className="rex-card"><h3>Investigation priorities</h3><p>Priorities are evidence acquisition and review tasks, not risk rankings.</p>
        <button type="button" className="rex-investigation" onClick={()=>open('gaps',{priority:true,resetJurisdiction:true})}><strong>{summary.priority.length} P0 source reviews</strong><span>Inspect evidence limits, source rights and missing scope.</span></button>
        <button type="button" className="rex-investigation" onClick={()=>open('materials')}><strong>Confirm material identity and composition</strong><span>Review {summary.historical.observations} historical reagent observations alongside exact Stago accessory references.</span></button>
        <button type="button" className="rex-investigation" onClick={()=>open('assessments')}><strong>Resolve applicability inputs</strong><span>Intended use, origin, jurisdiction, date and verified rule conditions remain necessary.</span></button>
        <button type="button" className="rex-investigation" onClick={()=>open('updates')}><strong>Review source updates</strong><span>{latest.length} most recent recorded reviews in {jurisdiction?jurisdictions[jurisdiction as keyof typeof jurisdictions]:'all reviewed jurisdictions'}; not effective dates.</span></button></div></div>
    <div className="rex-panel" aria-labelledby={id+'panel'}>
      <div className="rex-heading"><h3 id={id+'panel'} ref={panelHeading} tabIndex={-1}>{title}</h3>
        <a rel="noreferrer" href={publicWorkspaceUrl(window.location.href,'regulatory-sources')}>Open full source register</a></div>
      <div className="rex-tabs" aria-label="Overview details">{([['gaps','Source gaps'],['sources','All sources'],['materials','Materials'],['assessments','Assessment readiness'],['updates','Source updates']] as const).map(([key,label])=><button key={key} type="button" aria-pressed={panel===key} onClick={()=>open(key,key==='gaps'?{status:'gap'}:{})}>{label}</button>)}</div>
      {(panel==='sources'||panel==='gaps')&&<>
        <div className="rex-filters"><label>Regulatory family<select value={family} onChange={e=>setFamily(e.target.value)}><option value="">All source context</option>{regulatoryFamilies.map(([key,label])=><option key={key} value={key}>{label}</option>)}<option value="other">Other source context</option></select></label>
        <label>Source coverage state<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All states</option><option value="gap">Other than original checked</option>{Object.entries(coverage).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="rex-check"><input type="checkbox" checked={priority} onChange={e=>setPriority(e.target.checked)}/> P0 only</label><button type="button" onClick={()=>{setJurisdiction('');setFamily('');setStatus('');setPriority(false);}}>Clear overview filters</button></div>
        <div className="rex-queue-actions"><p role="status">{scoped.length} of {regulatorySourceRows.length} source slices shown. Coverage and legal applicability are separate.</p><button type="button" disabled={!scoped.length} onClick={()=>downloadQueue('json')}>Download investigation JSON</button><button type="button" disabled={!scoped.length} onClick={()=>downloadQueue('csv')}>Download investigation CSV</button></div><SourceList rows={scoped}/></>}
      {panel==='materials'&&<><p>These two Stago-specific cohorts have different evidence grains and cannot be added into a count of products or ingredients. Source jurisdiction selection does not filter these independent evidence cohorts.</p>
        <h4>Stago historical reagent evidence · original FDA reviews</h4>
        <section className="rex-material-list" aria-label="Historical reagent evidence summary">
          <div><strong>{summary.historical.observations} historical source observations</strong><span>{summary.historical.families} named reagent families · {summary.historical.decisions} FDA decisions</span><small>Historical product-family evidence; exact current REF, UDI and composition not established.</small><a href={publicWorkspaceUrl(window.location.href,'material-assessment')}>Investigate historical reagent evidence</a></div>
          <div><strong>Association roles</strong>{summary.historical.roles.map(role=><span key={role.id}>{role.count} · {role.label}</span>)}<small>Analytes and test samples are not ingredient evidence. No regulatory applicability established.</small></div>
        </section>
        <p>Individual indexed accessory observations are available in the material investigation register above.</p>
      </>}
      {panel==='assessments'&&<><p className="rex-empty"><strong>Not assessed.</strong> No Stago product has been assessed against a rule in this release. A source record alone does not establish a requirement, authorization or noncompliance.</p>
        <p><strong>Source records are available to review.</strong> Source jurisdiction describes the records you’re browsing, not the shipment destination or the jurisdiction for an assessment. In view: <strong>{jurisdiction?jurisdictions[jurisdiction as keyof typeof jurisdictions]:'All reviewed jurisdictions'}</strong>.</p>
        <button type="button" onClick={()=>open('sources')}>Review source records in this scope</button>
        <h4>Inputs required before evaluating applicability</h4><div className="rex-material-list">{['Exact product/variant and original component evidence','Substance identifier, composition and origin where relevant','Documented intended use and activity','Actual jurisdiction and assessment date','Verified legal provision, conditions, exclusions and effective interval','Qualified specialist review where required'].map(x=><div key={x}><strong>{x}</strong><span>Missing or not verified at the required assessment grain</span></div>)}</div>
        <a href={publicWorkspaceUrl(window.location.href,'material-assessment')} rel="noreferrer">Investigate Stago material evidence</a></>}
      {panel==='updates'&&<>{(!jurisdiction||jurisdiction==='US')&&<UsDeviceImportAlert/>}<p>No legal-change event or effective-date transition is established by the source metadata dates in the review list below. The latest recorded reviews are a separate research activity measure. This list follows the source jurisdiction, not family, coverage or P0 filters.</p><p role="status">{latest.length} recent source reviews in {jurisdiction?jurisdictions[jurisdiction as keyof typeof jurisdictions]:'all reviewed jurisdictions'}.</p><SourceList rows={latest}/></>}
    </div>
  </section>;
}
