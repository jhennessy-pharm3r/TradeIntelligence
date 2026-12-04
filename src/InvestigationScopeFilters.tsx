import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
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

// Track exact same-document history entries, not matching URLs alone.
// Keep the listener alive while the scoped list is replaced by its source reader.
const materialHistoryKey='tradeInvestigationMaterialReader';
type MaterialTicket={id:string;side:'list'|'reader';observation:string};
let stopMaterialTracking:(()=>void)|undefined;
let materialReturn:{href:string;observation:string;target:string}|undefined;
let materialSequence=0;
function followHistoricalMaterial(event:MouseEvent<HTMLAnchorElement>,observation:string){
  if(!event.isTrusted||event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const anchor=event.currentTarget,from=new URL(location.href),to=new URL(anchor.href);
  const row=reagentRows.find(r=>r.id===observation);
  if(!row||to.hash!==historicalReviewHref(row.decision_id,row.id)||from.origin!==to.origin||
    from.pathname!==to.pathname||from.search!==to.search||from.href===to.href||
    (anchor.target&&anchor.target!=='_self')||anchor.hasAttribute('download'))return;
  const id=crypto.randomUUID?.()??Date.now().toString(36)+'-'+(++materialSequence).toString(36);
  const mark=(side:MaterialTicket['side']):MaterialTicket=>({id,side,observation});
  try{
    history.replaceState({...history.state,[materialHistoryKey]:mark('list')},'');
    history.pushState({[materialHistoryKey]:mark('reader')},'',to.href);
  }catch{return;}
  event.preventDefault();
  stopMaterialTracking?.();materialReturn=undefined;
  let previous=to.href;
  const observe=(e:Event)=>{
    const current=location.href,old=previous;
    if(current===old)return;
    previous=current;materialReturn=undefined;
    const ticket=history.state?.[materialHistoryKey] as MaterialTicket|undefined;
    if(e.type==='popstate'&&ticket?.id===id&&ticket.observation===observation){
      if(old===to.href&&current===from.href&&ticket.side==='list'){
        materialReturn={href:from.href,observation,target:to.hash};return;
      }
      if(old===from.href&&current===to.href&&ticket.side==='reader')return;
    }
    stopMaterialTracking?.();
  };
  window.addEventListener('popstate',observe,true);
  window.addEventListener('hashchange',observe,true);
  stopMaterialTracking=()=>{window.removeEventListener('popstate',observe,true);window.removeEventListener('hashchange',observe,true);stopMaterialTracking=undefined;};
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from.href,newURL:to.href}));
}

export function InvestigationMaterialEvidence({release,scope,keepHref}:{
  release:Release;scope:Extract<ResolvedInvestigationScope,{status:'selected'}>;keepHref:(href:string)=>string;
}){
  const root=useRef<HTMLElement>(null),hash=useAnalyticalHash();
  useLayoutEffect(()=>{
    const ticket=materialReturn;
    if(!ticket||ticket.href!==location.href||hash!==location.hash)return;
    const links=Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('a[data-investigation-material-opener]')??[])
      .filter(a=>a.dataset.investigationMaterialOpener===ticket.observation&&a.hash===ticket.target&&
        a.getClientRects().length&&!a.closest('[inert]')&&!a.closest('details:not([open])'));
    if(links.length!==1)return;
    // Cross-workspace Back can mount the list before the parent workspace and
    // browser history traversal finish their own focus restoration.
    // Retain the exact return ticket until the rendered anchor receives focus.
    const frame=requestAnimationFrame(()=>{
      if(materialReturn!==ticket||location.href!==ticket.href||!links[0].isConnected||
         !links[0].getClientRects().length||links[0].closest('[inert]'))return;
      links[0].focus();
      if(document.activeElement===links[0])materialReturn=undefined;
    });
    return()=>cancelAnimationFrame(frame);
  },[hash,scope]);
  const historical=reagentRows.filter(row=>scope.ids.historicalObservationIds.has(row.id));
  const indexed=materialEvidence(release,{page:'products',q:'',jurisdiction:'VN',record:''})
    .filter(row=>scope.ids.indexedObservationIds.has(row.id));
  return <section ref={root} className="ledger" aria-labelledby="investigation-material-heading">
    <h2 id="investigation-material-heading">Material evidence in this investigation</h2>
    <p>Historical and indexed observations are separate. Neither establishes current composition, sourcing, shipments or regulatory applicability.</p>
    {!historical.length&&!indexed.length?<p>No exact material observations are linked to this selection.</p>:<ul className="records">
      {historical.map(row=><li key={row.id}><a href={historicalReviewHref(row.decision_id,row.id)??undefined} data-investigation-material-opener={row.id} onClick={e=>followHistoricalMaterial(e,row.id)}>
        <div><small>Historical source · {row.product_family} · {reagentRoles[row.association_role]}</small><strong>{row.material_name}</strong></div>
        <span>{row.decision_id} · {row.source_locator.split(' · ')[0]} · Open reviewed record ↗</span></a></li>)}
      {indexed.map(row=>row.detail&&<li key={row.id}><a href={keepHref(row.detail.href)}>
        <div><small>Official index · {row.cells.product} · REF {row.cells.ref}</small><strong>{row.cells.material} · {row.cells.component}</strong></div>
        <span>Open evidence ↗</span></a></li>)}
    </ul>}
    <p>Open a reviewed record in its own source view; use Back to return to this selection. Search and evidence jurisdiction apply to published findings separately, not to these exact supporting observations.</p>
  </section>;
}
