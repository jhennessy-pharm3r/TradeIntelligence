import {useId,useLayoutEffect,useMemo,useRef,useState,type MouseEvent} from 'react';
import {buildProduct360,linkLabels,nodeLabels,type EvidenceNode} from './product-360';
import {networkGroups,nodeGroup,networkScope,networkNeighbors,dossierHref,relationshipMeaning,readNetworkFilters,type NetworkFilters,type NetworkGroup} from './product-network';
import {routeHref,type Release,type Route} from './model';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {evidenceJurisdictionOptions} from './evidence-jurisdiction-options';
import {RecordRelationshipGraph} from './RecordRelationshipGraph';
import './product-network.css';

const number=(n:number)=>n.toLocaleString('en-US');
const groupName=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![1];
const groupDescription=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![2];
const center=(id:NetworkGroup,compact=false)=>{
  if(compact){
    if(id==='materials')return {x:150,y:150};
    const ring=networkGroups.filter(g=>g[0]!=='materials');
    const i=ring.findIndex(g=>g[0]===id);
    const angle=i*Math.PI*2/ring.length-Math.PI/2;
    return {x:150+104*Math.cos(angle),y:150+104*Math.sin(angle)};
  }
  const i=networkGroups.findIndex(g=>g[0]===id);
  return {x:50+100*(i%3),y:50+100*Math.floor(i/3)};
};
const pageSize=8;
const historyKey='tradeIntelligenceNetworkReader';
type ReaderKind='source'|'dossier';
type ReaderOpener={selected:string;id:string;kind:ReaderKind;hash:string};

function readerHref(hash:string){
  // Share only the existing public reader route, never the caller's outer
  // document query or its submitted evidence search.
  const url=new URL(location.origin);
  url.pathname=location.pathname;
  url.hash=hash;
  return url.href;
}

let stopReaderTracking:(()=>void)|undefined;
let returningReader:{href:string;opener:ReaderOpener}|undefined;
let readerSequence=0;

function followNetworkReader(event:MouseEvent<HTMLAnchorElement>,opener:ReaderOpener){
  if(!event.isTrusted||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||
    !opener.hash.startsWith('#/')||event.currentTarget.href!==readerHref(opener.hash))return;
  const from=new URL(location.href),to=new URL(event.currentTarget.href);
  if(from.href===to.href||from.hash===to.hash)return;
  const id=crypto.randomUUID?.()??Date.now().toString(36)+'-'+(++readerSequence).toString(36);
  const mark=(side:'network'|'reader')=>({id,side});
  try {
    history.replaceState({...history.state,[historyKey]:mark('network')},'');
    history.pushState({[historyKey]:mark('reader')},'',to.href);
  }catch{return;}
  event.preventDefault();
  stopReaderTracking?.();
  returningReader=undefined;
  let previous=to.href;
  const notify=(oldURL:string,newURL:string)=>window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL}));
  const observe=(event:Event)=>{
    const current=location.href,old=previous;
    if(current===old)return;
    previous=current;
    returningReader=undefined;
    if(event.type!=='popstate')return;
    const entry=history.state?.[historyKey];
    const back=old===to.href&&current===from.href&&entry?.id===id&&entry.side==='network';
    const forward=old===from.href&&current===to.href&&entry?.id===id&&entry.side==='reader';
    if(back)returningReader={href:from.href,opener};
    // Same-document traversals that also change the outer query have no
    // native hashchange. Notify only for this exact marked reader/caller pair.
    if((back||forward)&&from.search!==to.search)notify(old,current);
  };
  window.addEventListener('popstate',observe,true);
  window.addEventListener('hashchange',observe,true);
  stopReaderTracking=()=>{
    window.removeEventListener('popstate',observe,true);
    window.removeEventListener('hashchange',observe,true);
  };
  notify(from.href,to.href);
}

function takeNetworkReturn(){
  if(returningReader?.href!==location.href)return;
  const opener=returningReader.opener;
  returningReader=undefined;
  return opener;
}

export function ProductNetwork({release,route,compact=false}:{release:Release;route:Route;compact?:boolean}){
  const hash=useAnalyticalHash();
  const heading=useId();
  const jurisdictions=useMemo(()=>{
    const {published,supporting}=evidenceJurisdictionOptions(release.claims.map(c=>c.jurisdiction),route.page,'');
    return [...published,...supporting];
  },[release,route.page]);
  const filters=useMemo(()=>readNetworkFilters(hash,jurisdictions),[hash,jurisdictions]);
  if(!filters)return <section className="pn-workspace" aria-labelledby={heading}>
    <header className="pn-heading"><div><p className="pn-kicker">Connected product intelligence</p><h3 id={heading}>Explore the Stago evidence network</h3>
      <p role="status">The evidence network can’t use these filters. Use a single search and a recognized source jurisdiction, or clear the filters to start again.</p></div>
      <a className="pn-primary" href={routeHref({page:route.page,q:'',jurisdiction:'',record:''})}>Clear network filters</a></header>
  </section>;
  if(route.page==='products'&&filters.q)return null;
  return <NetworkBrowser release={release} route={filters} heading={heading} hash={hash} compact={compact}/>;
}

function NetworkBrowser({release,route,heading,hash,compact}:{release:Release;route:NetworkFilters;heading:string;hash:string;compact:boolean}){
  const graph=useMemo(()=>buildProduct360(release),[release]);
  const scope=useMemo(()=>networkScope(graph,route),[graph,route.q,route.jurisdiction]);
  const [expanded,setExpanded]=useState(false);
  const showDetails=!compact||!!route.q||!!route.jurisdiction||expanded;
  const [group,setGroup]=useState<NetworkGroup>('materials');
  const [search,setSearch]=useState('');
  const [offset,setOffset]=useState(0);
  const [selected,setSelected]=useState('');
  const active=scope.buckets.get(group)!.length?group:networkGroups.find(([id])=>scope.buckets.get(id)!.length)?.[0]??group;
  const records=scope.buckets.get(active)!.filter(n=>[n.identifier,n.label,n.asFiledParty??''].some(s=>s.toLowerCase().includes(search.trim().toLowerCase())));
  const start=Math.min(offset,Math.max(0,Math.floor((records.length-1)/pageSize)*pageSize));
  const page=records.slice(start,start+pageSize);
  const node=records.find(n=>n.id===selected)??page[0];
  const related=node?networkNeighbors(scope,node.id):[];
  const selectedHeading=useRef<HTMLHeadingElement>(null);
  const focusOnSelection=useRef('');
  useLayoutEffect(()=>{
    if(focusOnSelection.current&&focusOnSelection.current===node?.id){
      focusOnSelection.current='';
      selectedHeading.current?.focus();
    }
  },[node?.id]);
  const choose=(next:NetworkGroup,id='')=>{setExpanded(true);setGroup(next);setSelected(id);setSearch('');const index=scope.buckets.get(next)!.findIndex(n=>n.id===id);setOffset(Math.max(0,Math.floor(index/pageSize)*pageSize));};
  const workspace=useRef<HTMLElement>(null);
  const returnFocus=useRef<ReaderOpener|null>(null);
  useLayoutEffect(()=>{
    const restored=takeNetworkReturn();
    if(!restored)return;
    const caller=scope.nodes.find(n=>n.id===restored.selected);
    if(!caller)return;
    const target=caller.id===restored.id?caller:networkNeighbors(scope,caller.id).find(n=>n.node.id===restored.id)?.node;
    if(!target||(restored.kind==='source'?target.href:dossierHref(target,route))!==restored.hash)return;
    returnFocus.current=restored;
    choose(nodeGroup[caller.kind],caller.id);
  },[hash,scope]);
  useLayoutEffect(()=>{
    const restored=returnFocus.current;
    if(!restored||restored.selected!==node?.id)return;
    returnFocus.current=null;
    const links=Array.from(workspace.current?.querySelectorAll<HTMLAnchorElement>('a[data-network-reader]')??[])
      .filter(link=>link.dataset.networkReader===restored.kind&&link.dataset.networkNode===restored.id
        &&link.href===readerHref(restored.hash)&&link.getClientRects().length>0);
    if(links.length===1)links[0].focus();
  },[hash,node?.id]);
  const recordLinks=(n:EvidenceNode)=>{
    const link=(kind:ReaderKind,to:string,label:string,linkText:string)=><a href={readerHref(to)} rel="noreferrer"
      data-network-reader={kind} data-network-node={n.id}
      onClick={event=>{if(node)followNetworkReader(event,{selected:node.id,id:n.id,kind,hash:to});}}
      aria-label={label}>{linkText}</a>;
    const dossier=dossierHref(n,route);
    return <div className="pn-actions">{n.href&&link('source',n.href,'Open source reader for '+n.label+' '+n.identifier,'Open source record')}
      {dossier&&link('dossier',dossier,'Open matching Product 360 dossiers for '+n.identifier,'Open Product 360')}
      {!n.href&&!dossier&&<span>No separate source record verified.</span>}</div>;
  };
  return <section ref={workspace} className={'pn-workspace'+(compact?' pn-compact':'')} aria-labelledby={heading}>
    <header className="pn-heading"><div><p className="pn-kicker">Connected product intelligence</p><h3 id={heading}>Explore the Stago evidence network</h3>
      <p>Choose a record type, then a record, to see how it connects to other evidence. Follow the links to the full source details.</p></div>
      <a className="pn-primary" href={routeHref({page:'regulation',q:'',jurisdiction:'',record:''})}>Investigate regulatory exposure</a></header>
    <div className="pn-summary" aria-live="polite"><strong>{number(scope.nodes.length)} evidence nodes</strong><span>{number(scope.edges.length)} documented links</span><span>{route.jurisdiction?'Source jurisdiction: '+route.jurisdiction:'All source jurisdictions'}{route.q?' · search matches and direct neighbors':''}</span></div>
    <p className="pn-note">These are source records and reference dossiers, not a count of unique products. Lines show existing documented connections only; a missing line is not proof that no relationship exists.</p>
    <div className={'pn-layout'+(showDetails?'':' pn-overview-closed')}>
      <div className="pn-map">
        <svg viewBox="0 0 300 300" preserveAspectRatio="none" className="pn-lines" aria-hidden="true" focusable="false">
          {scope.connections.filter(e=>e.from!==e.to).map(e=>{
            const a=center(e.from,compact),b=center(e.to,compact),highlight=e.from===active||e.to===active;
            return <line key={e.from+':'+e.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={highlight?'#197e72':'#9db4b7'} strokeWidth={Math.min(3.5,0.7+Math.log10(e.count+1))} strokeOpacity={highlight?0.9:0.55}/>;
          })}
        </svg>
        <div className="pn-clusters" aria-label="Evidence record types">{networkGroups.map(([id,label])=>{
          const count=scope.buckets.get(id)!.length;
          return <button key={id} type="button" className={'pn-node pn-'+id} style={compact?{left:center(id,true).x/3+'%',top:center(id,true).y/3+'%'}:undefined} aria-pressed={active===id} disabled={!count} onClick={()=>choose(id)}><strong>{number(count)}</strong><span>{label}</span></button>;
        })}</div>
        <p className="pn-note">Lines join record categories only when a source-backed link exists. Thicker lines represent more links; internal links within a category remain in the record details.</p>
      </div>
      {showDetails&&<div className="pn-browser">
        <h4>{groupName(active)}</h4><p>{groupDescription(active)}</p>
        <label>Find within this record type<input type="search" value={search} onChange={e=>{setSearch(e.currentTarget.value);setOffset(0);setSelected('');}} placeholder="Name or identifier"/></label>
        <div className="pn-page"><span>{records.length?number(start+1)+'–'+number(start+page.length)+' of '+number(records.length):'No matching records'}</span><div><button type="button" disabled={!start} onClick={()=>{setOffset(Math.max(0,start-pageSize));setSelected('')}}>Previous</button><button type="button" disabled={start+pageSize>=records.length} onClick={()=>{setOffset(start+pageSize);setSelected('')}}>Next</button></div></div>
        <ul className="pn-records">{page.map(n=><li key={n.id}><button type="button" aria-pressed={node?.id===n.id} onClick={()=>setSelected(n.id)}><b>{n.label}</b><small>{nodeLabels[n.kind]} · {n.identifier}</small></button></li>)}</ul>
      </div>}
    </div>
    {compact&&!route.q&&!route.jurisdiction&&<button className="pn-expand" type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Hide record details':'Browse connected records'}</button>}
    {showDetails&&(node?<div className="pn-detail" aria-live="polite">
      <div className="pn-kicker">Selected evidence record</div><h4 ref={selectedHeading} tabIndex={-1}>{node.label}</h4>
      <dl className="pn-fields"><div><dt>Record type</dt><dd>{nodeLabels[node.kind]}</dd></div><div><dt>Identifier</dt><dd>{node.identifier}</dd></div><div><dt>Source jurisdiction</dt><dd>{node.jurisdiction??'Not assigned'}</dd></div>{node.asFiledParty&&<div><dt>Reported party</dt><dd>{node.asFiledParty}</dd></div>}{node.date&&<div><dt>Source event date</dt><dd>{node.date}</dd></div>}</dl>
      <p className="pn-locator">Source: {node.locator}</p>{recordLinks(node)}
      <RecordRelationshipGraph node={node} scope={scope} onSelect={(other,keyboard)=>{if(keyboard)focusOnSelection.current=other.id;choose(nodeGroup[other.kind],other.id);}}/>
      <h5>Why these records are connected ({number(related.length)})</h5>
      {related.length?<ul className="pn-connections">{related.map(({edge,node:other})=>{
        const [meaning,limit]=relationshipMeaning[edge.kind];
        return <li key={edge.kind+':'+other.id}><button className="pn-textbutton" type="button" onClick={e=>{if(e.detail===0)focusOnSelection.current=other.id;choose(nodeGroup[other.kind],other.id);}}>{other.label} · {other.identifier}</button><p><b>{linkLabels[edge.kind]}:</b> {meaning}</p><p className="pn-limit">Limit: {limit}</p>{recordLinks(other)}</li>;
      })}</ul>:<p>No directly connected records in this selection. This is not evidence of absence or noncompliance.</p>}
    </div>:<p className="pn-note">No admitted records match the selected scope. Change the filters to explore other evidence.</p>)}
    <footer className="pn-footer">Product 360 connections are evidence relationships, not a regulatory determination. For historical reagent composition and jurisdiction-specific source research, open Regulatory exposure.</footer>
  </section>;
}
