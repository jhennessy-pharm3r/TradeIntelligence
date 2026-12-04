import type {Release} from './model';
import {materialEvidence} from './material-evidence';
import {reagentRoles,reagentRows} from './material-assessment/fda-reagent-evidence';
import {historicalReviewHref} from './historical-reagent-links';
import type {InvestigationDimension,InvestigationIndex,ResolvedInvestigationScope} from './stago-investigation-scope';
import './investigation-scope.css';

const dimensions:readonly [InvestigationDimension,string,string][]=[
  ['company','Company','All companies'],['product','Product','All products'],['material','Material','All materials'],
];
export function InvestigationScopeFilters({index,scope,onChange,clearHref}:{
  index:InvestigationIndex;scope:ResolvedInvestigationScope;onChange:(dimension:InvestigationDimension,id:string)=>void;clearHref:string;
}){
  const current=scope.status==='selected'?scope.selection:{};
  return <fieldset className="investigation-filters">
    <legend>Investigate across workspaces</legend>
    <div className="investigation-filter-inputs">{dimensions.map(([key,label,defaultLabel])=>
      <label key={key}>{label}<select value={current[key]??''} onChange={e=>onChange(key,e.currentTarget.value)}><option value="">{defaultLabel}</option>
      {index.options[key].map(option=><option value={option.id} key={option.id}>{option.label}</option>)}</select></label>
    )}{scope.status==='selected'&&<a className="investigation-reset" href={clearHref}>Clear investigation selection</a>}</div>
  </fieldset>;
}

export function InvestigationScopeSummary({scope,clearHref}:{scope:Extract<ResolvedInvestigationScope,{status:'selected'}>;clearHref?:string}){
  return <section className="notice investigation-summary" aria-label="Current investigation selection">
    <h2>Current investigation selection</h2>
    <ul>{dimensions.flatMap(([key,label])=>{
      const option=scope.options[key];
      return option?[<li key={key}><strong>{label}:</strong> {option.label}</li>]:[];
    })}</ul>
    <p>{scope.noMatches?'These selections have no exact shared record. Nothing was broadened.':'Only records with exact documented matches across the selected filters are in the investigation.'}</p>
    {clearHref&&<a className="investigation-reset" href={clearHref}>Clear investigation selection</a>}
  </section>;
}

export function InvestigationMaterialEvidence({release,scope,keepHref}:{
  release:Release;scope:Extract<ResolvedInvestigationScope,{status:'selected'}>;keepHref:(href:string)=>string;
}){
  const historical=reagentRows.filter(row=>scope.ids.historicalObservationIds.has(row.id));
  const indexed=materialEvidence(release,{page:'products',q:'',jurisdiction:'VN',record:''})
    .filter(row=>scope.ids.indexedObservationIds.has(row.id));
  return <section className="ledger" aria-labelledby="investigation-material-heading">
    <h2 id="investigation-material-heading">Material evidence in this investigation</h2>
    <p>Historical and indexed observations are separate. Neither establishes current composition, sourcing, shipments or regulatory applicability.</p>
    {!historical.length&&!indexed.length?<p>No exact material observations are linked to this selection.</p>:<ul className="records">
      {historical.map(row=><li key={row.id}><a href={historicalReviewHref(row.decision_id,row.id)??undefined}>
        <div><small>Historical source · {row.product_family} · {reagentRoles[row.association_role]}</small><strong>{row.material_name}</strong></div>
        <span>{row.decision_id} · {row.source_locator.split(' · ')[0]} · Open reviewed record ↗</span></a></li>)}
      {indexed.map(row=>row.detail&&<li key={row.id}><a href={keepHref(row.detail.href)}>
        <div><small>Official index · {row.cells.product} · REF {row.cells.ref}</small><strong>{row.cells.material} · {row.cells.component}</strong></div>
        <span>Open evidence ↗</span></a></li>)}
    </ul>}
    <p>Open a reviewed record in its own source view; use Back to return to this selection. Search and evidence jurisdiction apply to published findings separately, not to these exact supporting observations.</p>
  </section>;
}
