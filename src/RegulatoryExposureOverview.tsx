import {useId,useMemo,useRef,useState} from 'react';
import type {Release} from './model';
import type {PublicMaterialExample,PublicMaterialSource} from './material-assessment/material-assessment';
import {regulatorySourceRows} from './regulatory-source-register-data';
import {coverage,jurisdictions,sourceReceiptUrl,type SourceRow} from './regulatory-source-register';
import {coverageFamilyMatrix,exposureSummary,filterExposureSources,regulatoryFamilies,sourceFamilies,exposureInvestigationExport,exposureInvestigationCsv,latestReviewedSources} from './regulatory-exposure-overview';
import {materialRegisterHrefForRef} from './material-evidence';
import {publicWorkspaceUrl} from './public-workspaces';
import './regulatory-exposure-overview.css';

type Panel='materials'|'sources'|'gaps'|'assessments'|'updates';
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
export function RegulatoryExposureOverview({release,examples,source}:{release:Release;examples:readonly PublicMaterialExample[];source?:PublicMaterialSource}){
  const id=useId(),panelHeading=useRef<HTMLHeadingElement>(null);
  const [panel,setPanel]=useState<Panel>('gaps'),[jurisdiction,setJurisdiction]=useState(''),[family,setFamily]=useState(''),[status,setStatus]=useState('gap'),[priority,setPriority]=useState(false);
  const summary=useMemo(()=>exposureSummary(release,regulatorySourceRows,examples,source),[release,examples,source]);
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
    {value:summary.knownMaterials.length,label:'Documented public material examples',note:'Generic examples, not Stago ingredients',action:()=>open('materials')},
    {value:summary.refs,label:'Exact accessory references',note:summary.hardware.length+' indexed material/component observations',action:()=>open('materials')},
    {value:summary.jurisdictions,label:'Source jurisdictions',note:regulatorySourceRows.length+' selected source slices',action:()=>open('sources',{resetJurisdiction:true})},
    {value:summary.families+'/'+regulatoryFamilies.length,label:'Families with source context',note:'Includes authority pointers, not assessed controls',action:()=>open('sources',{resetJurisdiction:true})},
    {value:summary.gaps.length,label:'Source slices with open access/readiness gaps',note:'Not a count of legal obligations',action:()=>open('gaps',{status:'gap',resetJurisdiction:true})},
    {value:'Not assessed',label:'Product-specific regulatory exposure',note:'No admitted material-to-rule assessment cohort',action:()=>open('assessments')},
  ];
  const title=panel==='materials'?'Documented material evidence':panel==='assessments'?'Assessment readiness':panel==='updates'?'Latest recorded source reviews':panel==='gaps'?'Priority investigations and source gaps':'Regulatory source slices';
  return <section className="rex" aria-labelledby={id+'title'}>
    <div className="rex-heading"><div><p className="kicker">REGULATORY INTELLIGENCE · PUBLIC EVIDENCE</p><h2 id={id+'title'}>Regulatory exposure overview</h2>
      <p>Identify documented material evidence, relevant source context and the missing inputs for a qualified assessment.</p></div>
      <a className="rex-primary" rel="noreferrer" href={publicWorkspaceUrl(window.location.href,'material-assessment')}>Open assessment workspace</a></div>
    <div className="rex-metrics">{metrics.map(m=><button type="button" key={m.label} onClick={m.action}><strong>{m.value}</strong><span>{m.label}</span><small>{m.note}</small></button>)}</div>
    <div className="rex-grid"><div className="rex-card"><div className="rex-heading"><div><h3>Coverage across regulatory families</h3><p>Source slices only · families can overlap. The matrix follows source jurisdiction; family, coverage and P0 filters narrow the investigation list below. Dashboard KPIs describe all reviewed jurisdictions.</p></div>
      <label><span id={id+'source-jurisdiction-label'}>Source jurisdiction</span><select aria-labelledby={id+'source-jurisdiction-label'} value={jurisdiction} onChange={e=>setJurisdiction(e.target.value)}><option value="">All reviewed jurisdictions</option>{[...new Set(regulatorySourceRows.map(r=>r.jurisdiction))].sort().map(j=><option key={j} value={j}>{jurisdictions[j]}</option>)}</select></label></div>
      <div className="rex-family-list">{matrix.map(row=><button type="button" key={row.id} onClick={()=>open('sources',{family:row.id})} aria-label={row.label+': '+row.rows.length+' source slices'}>
        <span>{row.label}</span><span className="rex-bar" aria-hidden="true">{row.rows.length>0&&<><i style={{width:(row.counts.replayed/row.rows.length*100)+'%'}}/><b style={{width:((row.rows.length-row.counts.replayed)/row.rows.length*100)+'%'}}/></>}</span><strong>{row.rows.length}</strong></button>)}</div>
      <p className="rex-note"><i className="rex-dot"/> Original checked, bounded <i className="rex-dot rex-dot-gap"/> Other status · no inference of applicability</p></div>
      <div className="rex-card"><h3>Investigation priorities</h3><p>Priorities are evidence acquisition and review tasks, not risk rankings.</p>
        <button type="button" className="rex-investigation" onClick={()=>open('gaps',{priority:true,resetJurisdiction:true})}><strong>{summary.priority.length} P0 source reviews</strong><span>Inspect evidence limits, source rights and missing scope.</span></button>
        <button type="button" className="rex-investigation" onClick={()=>open('materials')}><strong>Confirm material identity and composition</strong><span>Review {summary.historical.observations} historical reagent observations alongside exact accessory references and generic examples.</span></button>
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
      {panel==='materials'&&<><p>These three cohorts have different evidence grains and cannot be added into a count of products or ingredients. No association between a generic material example and Stago is inferred. Source jurisdiction selection does not filter these independent evidence cohorts.</p>
        <h4>Stago historical reagent evidence · original FDA reviews</h4>
        <section className="rex-material-list" aria-label="Historical reagent evidence summary">
          <div><strong>{summary.historical.observations} historical source observations</strong><span>{summary.historical.families} named reagent families · {summary.historical.decisions} FDA decisions</span><small>Historical product-family evidence; exact current REF, UDI and composition not established.</small><a href={publicWorkspaceUrl(window.location.href,'material-assessment')}>Investigate historical reagent evidence</a></div>
          <div><strong>Association roles</strong>{summary.historical.roles.map(role=><span key={role.id}>{role.count} · {role.label}</span>)}<small>Analytes and test samples are not ingredient evidence. No regulatory applicability established.</small></div>
        </section>
        <h4>Stago accessory material evidence · indexed, not original bytes</h4>
        {summary.hardware.length?<div className="rex-material-list">{summary.hardware.map(r=><div key={r.id}><strong>{r.cells.material} · REF {r.cells.ref}</strong><span>{r.cells.product} · {r.cells.component}</span><small>{r.cells.locator} · grade and revision date not established</small>{r.detail&&<a href={r.detail.href}>Open exact product evidence</a>}{typeof r.cells.ref==='string'&&materialRegisterHrefForRef(r.cells.ref)&&<a href={materialRegisterHrefForRef(r.cells.ref)}>Investigate REF {r.cells.ref} readiness</a>}</div>)}</div>:<p>No eligible indexed accessory evidence in this release.</p>}
        <h4>Generic published examples · no product association</h4>
        <div className="rex-material-list">{summary.knownMaterials.map(m=><div key={m.id}><strong>{m.name}</strong><span>{m.family}</span><small>{m.witness?.dateKind}: {m.witness?.date}</small>{m.witness&&<a href={m.witness.url} target="_blank" rel="noreferrer">Official material reference (new tab)</a>}</div>)}</div></>}
      {panel==='assessments'&&<><p className="rex-empty"><strong>Not assessed.</strong> The current public release contains no admitted product-specific material-to-rule assessment table. Generic source references do not establish a requirement, authorization or noncompliance.</p>
        <h4>Inputs required before evaluating applicability</h4><div className="rex-material-list">{['Exact product/variant and original component evidence','Substance identifier, composition and origin where relevant','Documented intended use and activity','Actual jurisdiction and assessment date','Verified legal provision, conditions, exclusions and effective interval','Qualified specialist review where required'].map(x=><div key={x}><strong>{x}</strong><span>Missing or not verified at the required assessment grain</span></div>)}</div>
        <a href={publicWorkspaceUrl(window.location.href,'material-assessment')} rel="noreferrer">Review admitted public material examples</a></>}
      {panel==='updates'&&<><p>No legal-change event or effective-date transition is established by these source metadata dates. The latest recorded reviews are a separate research activity measure. This list follows the source jurisdiction, not family, coverage or P0 filters.</p><p role="status">{latest.length} recent source reviews in {jurisdiction?jurisdictions[jurisdiction as keyof typeof jurisdictions]:'all reviewed jurisdictions'}.</p><SourceList rows={latest}/></>}
    </div>
  </section>;
}
