import {useId,useLayoutEffect,useMemo,useRef,useState,type MouseEvent} from 'react';
import {buildProduct360,linkLabels,nodeLabels,type EvidenceNode,type LinkKind,type Product360Graph} from './product-360';
import {networkGroups,nodeGroup,networkScope,networkNeighbors,dossierHref,relationshipMeaning,readNetworkFilters,type NetworkFilters,type NetworkGroup} from './product-network';
import {routeHref,type Release,type Route} from './model';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {evidenceJurisdictionOptions} from './evidence-jurisdiction-options';
import {globalNetworkPath} from './global-network-route';
import {RecordRelationshipGraph} from './RecordRelationshipGraph';
import {SubsequentCodeSource} from './SubsequentCodeSource';
import {NetworkGraphViewport} from './NetworkGraphViewport';
import {preserveInvestigationScope} from './stago-investigation-scope';
import './product-network.css';

const number=(n:number)=>n.toLocaleString('en-US');
const groupName=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![1];
const groupDescription=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![2];
const overviewLayout:Record<NetworkGroup,readonly [number,number]>={
  catalogue:[150,38],udi:[246,55],international:[251,142],documents:[246,231],
  applications:[150,261],trade:[54,231],facilities:[49,142],listings:[54,55],materials:[150,145],
};
const fullLayout:Record<NetworkGroup,readonly [number,number]>={
  udi:[48,56],catalogue:[150,43],documents:[252,60],
  listings:[48,146],applications:[150,153],materials:[252,155],
  facilities:[48,244],trade:[150,250],international:[252,244],
};
const center=(id:NetworkGroup,overview=false,full=false)=>{
  if(overview||full){const [x,y]=(overview?overviewLayout:fullLayout)[id];return {x,y};}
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

export function ProductNetwork({release,route,overview=false,investigationGraph}:{release:Release;route:Route;overview?:boolean;investigationGraph?:Product360Graph}){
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
  return <NetworkBrowser release={release} investigationGraph={investigationGraph} route={filters} heading={heading} hash={hash} overview={overview} fullCanvas={hash.split('?',1)[0]===globalNetworkPath}/>;
}

function NetworkBrowser({release,route,heading,hash,fullCanvas,overview,investigationGraph}:{release:Release;route:NetworkFilters;heading:string;hash:string;fullCanvas:boolean;overview:boolean;investigationGraph?:Product360Graph}){
  const graph=useMemo(()=>investigationGraph??buildProduct360(release),[release,investigationGraph]);
  const scope=useMemo(()=>networkScope(graph,route),[graph,route.q,route.jurisdiction]);
  const [overviewRecords,setOverviewRecords]=useState(()=>!!route.q||!!investigationGraph||returningReader?.href===location.href);
  const showRecords=!overview||overviewRecords||!!route.q||!!investigationGraph;
  const [group,setGroup]=useState<NetworkGroup>('materials');
  const [search,setSearch]=useState('');
  const [offset,setOffset]=useState(0);
  const [selected,setSelected]=useState('');
  const [layer,setLayer]=useState<LinkKind|''>('');
  const [materialPaths,setMaterialPaths]=useState(false);
  const [zoom,setZoom]=useState(100);
  const [expanded,setExpanded]=useState(false);
  const canvas=useRef<HTMLDivElement>(null);
  const browserTitle=useRef<HTMLHeadingElement>(null);
  const graphEdges=useMemo(()=>{
    if(!fullCanvas||!materialPaths)return scope.edges;
    // Preserve a decision-document link only if the exact review has a
    // documented material observation in scope; groups do not imply paths.
    const reviews=new Set(scope.edges.filter(edge=>edge.kind==='review-historical-material').map(edge=>edge.from));
    return scope.edges.filter(edge=>edge.kind==='ref-indexed-material'||edge.kind==='review-historical-material'||
      (edge.kind==='application-reviewed-document'&&reviews.has(edge.to)));
  },[scope.edges,fullCanvas,materialPaths]);
  const layers=useMemo(()=>[...new Set(graphEdges.map(edge=>edge.kind))].sort(),[graphEdges]);
  const visibleLayer=layers.includes(layer as LinkKind)?layer:'';
  const renderedGraph=useMemo(()=>{
    if(!fullCanvas||(!materialPaths&&!visibleLayer))return {connections:scope.connections,count:scope.edges.length};
    const endpointGroups=new Map(scope.nodes.map(n=>[n.id,nodeGroup[n.kind]]));
    const byGroup=new Map<string,{from:NetworkGroup;to:NetworkGroup;count:number}>();
    let count=0;
    for(const edge of graphEdges){
      if(visibleLayer&&edge.kind!==visibleLayer)continue;
      const [from,to]=[endpointGroups.get(edge.from)!,endpointGroups.get(edge.to)!].sort() as [NetworkGroup,NetworkGroup];
      const key=from+':'+to;
      const bundle=byGroup.get(key)??{from,to,count:0};
      bundle.count++;count++;byGroup.set(key,bundle);
    }
    return {connections:[...byGroup.values()],count};
  },[scope,fullCanvas,visibleLayer,materialPaths,graphEdges]);
  const resetCanvas=()=>{setLayer('');setMaterialPaths(false);setZoom(100);setExpanded(false);canvas.current?.scrollTo({left:0,top:0});};
  const active=scope.buckets.get(group)!.length?group:networkGroups.find(([id])=>scope.buckets.get(id)!.length)?.[0]??group;
  const preview=useMemo(()=>{
    if(!fullCanvas)return null;
    const byId=new Map(scope.nodes.map(n=>[n.id,n]));
    const candidates=graphEdges.filter(edge=>
      (!visibleLayer||edge.kind===visibleLayer)&&
      (nodeGroup[byId.get(edge.from)!.kind]===active||nodeGroup[byId.get(edge.to)!.kind]===active));
    const edge=candidates.find(edge=>edge.kind==='review-historical-material')??candidates[0];
    return edge?{kind:edge.kind,from:byId.get(edge.from)!,to:byId.get(edge.to)!}:null;
  },[active,fullCanvas,graphEdges,scope.nodes,visibleLayer]);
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
  const choose=(next:NetworkGroup,id='')=>{if(overview)setOverviewRecords(true);setGroup(next);setSelected(id);setSearch('');const index=scope.buckets.get(next)!.findIndex(n=>n.id===id);setOffset(Math.max(0,Math.floor(index/pageSize)*pageSize));};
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
  },[hash,node?.id,showRecords]);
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
  return <section ref={workspace} className={'pn-workspace'+(fullCanvas?' pn-full':'')} aria-label={fullCanvas?'Explore the Stago evidence network':undefined} aria-labelledby={fullCanvas?undefined:heading}>
    {!fullCanvas&&<><header className="pn-heading"><div><p className="pn-kicker">Connected product intelligence</p><h3 id={heading}>Explore the Stago evidence network</h3>
      <p>Choose a record type, then a record, to see how it connects to other evidence. Follow the links to the full source details.</p></div>
      {!overview&&<a className="pn-primary" href={preserveInvestigationScope(hash,routeHref({page:'regulation',q:'',jurisdiction:'',record:''}))??hash}>Investigate regulatory exposure</a>}</header>
      <ScopeSummary nodes={scope.nodes.length} links={scope.edges.length} route={route} scoped={!!investigationGraph}/></>}
    {!fullCanvas&&!overview&&<p className="pn-note">These are source records and reference dossiers, not a count of unique products. Lines show existing documented connections only; a missing line is not proof that no relationship exists.</p>}
    <div className="pn-layout">
      <NetworkGraphViewport enabled={fullCanvas} hash={hash} canvas={canvas} onBrowse={()=>browserTitle.current?.focus()}>
      {(browse,launch)=><div className={'pn-map'+(overview?' pn-overview-map':'')}>
        {fullCanvas&&<div className="pn-canvas-tools" role="group" aria-label="Graph controls">
          <div className="pn-graph-views" role="group" aria-label="Graph view">
            <button type="button" aria-label="All connections" aria-pressed={!materialPaths} onClick={()=>{setMaterialPaths(false);setLayer('');}}>All connections</button>
            <button type="button" aria-label="Material pathways" aria-pressed={materialPaths} onClick={()=>{setMaterialPaths(true);setLayer('');choose('materials');}}>Material pathways</button>
          </div>
          {launch}
          <div className="pn-layer-control"><label htmlFor={heading+'-layer'}>Connection layer</label>
            <select id={heading+'-layer'} value={visibleLayer} onChange={e=>setLayer(e.currentTarget.value as LinkKind|'')}>
              <option value="">All documented links</option>{layers.map(kind=><option key={kind} value={kind}>{linkLabels[kind]}</option>)}
            </select>
          </div>
          <div className="pn-canvas-actions">
            <button type="button" aria-label="Zoom out knowledge graph" disabled={zoom===100} onClick={()=>setZoom(v=>v-25)}>−</button>
            <span aria-live="polite">{zoom}%</span>
            <button type="button" aria-label="Zoom in knowledge graph" disabled={zoom===175} onClick={()=>setZoom(v=>v+25)}>+</button>
          </div>
        </div>}
        <div ref={canvas} className={fullCanvas?'pn-canvas-frame':undefined}
          role={fullCanvas?'region':undefined} aria-label={fullCanvas?'Evidence group diagram':undefined} tabIndex={fullCanvas?0:undefined}>
        <div className={fullCanvas?'pn-canvas-board'+(expanded?' pn-canvas-expanded':''):undefined} style={fullCanvas?{width:zoom+'%'}:undefined}>
        <svg viewBox="0 0 300 300" preserveAspectRatio="none" className="pn-lines" aria-hidden="true" focusable="false">
          {renderedGraph.connections.filter(e=>e.from!==e.to).map(e=>{
            const a=center(e.from,overview,fullCanvas),b=center(e.to,overview,fullCanvas),highlight=e.from===active||e.to===active;
            return <line key={e.from+':'+e.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={fullCanvas?(highlight?'#2870a5':'#607a9a'):(highlight?'#197e72':'#9db4b7')} vectorEffect={fullCanvas?'non-scaling-stroke':undefined} strokeWidth={Math.min(3.5,0.7+Math.log10(e.count+1))} strokeOpacity={highlight?0.9:0.55}/>;
          })}
        </svg>
        <div className="pn-clusters" aria-label="Evidence record types">{networkGroups.map(([id,label])=>{
          const count=scope.buckets.get(id)!.length;
          const position=overview||fullCanvas?center(id,overview,fullCanvas):null;
          const linked=fullCanvas&&renderedGraph.connections.some(edge=>edge.from!==edge.to&&(edge.from===id||edge.to===id));
          return <button key={id} type="button" className={'pn-node pn-'+id} style={position?{left:position.x/3+'%',top:position.y/3+'%'}:undefined} data-connected={fullCanvas?linked:undefined} aria-pressed={active===id} disabled={!count} onClick={()=>choose(id)}>{fullCanvas?<><span className="pn-node-marker" aria-hidden="true"/><span className="pn-node-copy">{label}<small>{number(count)} {count===1?'record':'records'}</small></span></>:<><strong>{number(count)}</strong><span>{label}</span></>}</button>;
        })}</div>
        </div></div>
        {fullCanvas?<><aside className="pn-link-preview" aria-label="Example connection">
          <div aria-live="polite"><strong>Example connection: {groupName(active)}</strong>
            {preview?<><p><b>{preview.from.label}</b> <span aria-label="linked to">↔</span> <b>{preview.to.label}</b></p><p>{relationshipMeaning[preview.kind][0]} {relationshipMeaning[preview.kind][1]}</p></>:
              <p>No documented connection for this group in the current layer and evidence scope.</p>}
          </div>
          {preview&&<button type="button" onClick={()=>{choose(active,nodeGroup[preview.from.kind]===active?preview.from.id:preview.to.id);browse();}}>Find this record in the table</button>}
        </aside><div className="pn-canvas-legend">
          <div><h3 id={heading}>Explore documented connections</h3><strong aria-live="polite">{number(renderedGraph.count)} documented links in this layer</strong><p>{materialPaths?'Material observations and linked source documents in this scope, not findings about current ingredients or regulatory requirements. ':'Thicker lines mean more links between groups. '}Dashed nodes have no links to other groups in this view. Zoom and use the scroll area or arrow keys to pan.</p></div>
          <div className="pn-canvas-actions">
            <button type="button" aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Standard size':'Expand canvas'}</button>
            <button type="button" onClick={resetCanvas}>Reset canvas</button>
            <button type="button" onClick={browse}>Browse records in a table</button>
          </div>
        </div></>:<p className="pn-note">{overview&&'These are source records and reference dossiers, not unique products. '}Lines join record categories only when a source-backed link exists. Thicker lines represent more links; internal links within a category remain in the record details.</p>}
      </div>}
      </NetworkGraphViewport>
      {fullCanvas&&<ScopeSummary nodes={scope.nodes.length} links={scope.edges.length} route={route} scoped={!!investigationGraph}/>}
      {overview&&!route.q&&!investigationGraph&&<div className="pn-preview-disclosure"><button type="button" aria-expanded={showRecords} aria-controls={showRecords?heading+'-overview-records':undefined} onClick={()=>setOverviewRecords(v=>!v)}>{showRecords?'Hide record details':'Show record details'}</button><span>Choose a group to explore its source records.</span></div>}
      {showRecords&&<div className="pn-browser" id={overview?heading+'-overview-records':undefined}>
        <h4 ref={browserTitle} tabIndex={fullCanvas?-1:undefined}>{groupName(active)}</h4><p>{groupDescription(active)}</p>
        <label>Find within this record type<input type="search" value={search} onChange={e=>{setSearch(e.currentTarget.value);setOffset(0);setSelected('');}} placeholder="Name or identifier"/></label>
        <div className="pn-page"><span>{records.length?number(start+1)+'–'+number(start+page.length)+' of '+number(records.length):'No matching records'}</span><div><button type="button" disabled={!start} onClick={()=>{setOffset(Math.max(0,start-pageSize));setSelected('')}}>Previous</button><button type="button" disabled={start+pageSize>=records.length} onClick={()=>{setOffset(start+pageSize);setSelected('')}}>Next</button></div></div>
        {fullCanvas?<table className="pn-record-table" aria-label="Records in this group">
          <thead><tr><th scope="col">Source record</th><th scope="col">Record type and identifier</th></tr></thead>
          <tbody>{page.map(n=><tr key={n.id}><td><button type="button" aria-pressed={node?.id===n.id} onClick={()=>setSelected(n.id)}
              aria-label={n.label+' · '+nodeLabels[n.kind]+' · '+n.identifier}>{n.label}</button></td>
            <td>{nodeLabels[n.kind]}<br/><strong>{n.identifier}</strong></td></tr>)}</tbody>
        </table>:<ul className="pn-records">{page.map(n=><li key={n.id}><button type="button" aria-pressed={node?.id===n.id} onClick={()=>setSelected(n.id)}><b>{n.label}</b><small>{nodeLabels[n.kind]} · {n.identifier}</small></button></li>)}</ul>}
      </div>}
    </div>
    {showRecords&&node?<div className="pn-detail" aria-live="polite">
      <div className="pn-kicker">Selected evidence record</div><h4 ref={selectedHeading} tabIndex={-1}>{node.label}</h4>
      <dl className="pn-fields"><div><dt>Record type</dt><dd>{nodeLabels[node.kind]}</dd></div><div><dt>Identifier</dt><dd>{node.identifier}</dd></div><div><dt>Source jurisdiction</dt><dd>{node.jurisdiction??'Not assigned'}</dd></div>{node.asFiledParty&&<div><dt>Reported party</dt><dd>{node.asFiledParty}</dd></div>}{node.date&&<div><dt>Source event date</dt><dd>{node.date}</dd></div>}</dl>
      <p className="pn-locator">Source: {node.locator}</p>{recordLinks(node)}
      <RecordRelationshipGraph node={node} scope={scope} onSelect={(other,keyboard)=>{if(keyboard)focusOnSelection.current=other.id;choose(nodeGroup[other.kind],other.id);}}/>
      <h5>Why these records are connected ({number(related.length)})</h5>
      {related.length?<ul className="pn-connections">{related.map(({edge,node:other})=>{
        const [meaning,limit]=relationshipMeaning[edge.kind];
        return <li key={edge.kind+':'+other.id}><button className="pn-textbutton" type="button" onClick={e=>{if(e.detail===0)focusOnSelection.current=other.id;choose(nodeGroup[other.kind],other.id);}}>{other.label} · {other.identifier}</button><p><b>{linkLabels[edge.kind]}:</b> {meaning}</p>{edge.evidence&&<><p className="pn-locator">{edge.evidence.summary} Source: {edge.evidence.locator}.</p><SubsequentCodeSource evidence={edge.evidence}/></>}<p className="pn-limit">Limit: {limit}</p>{recordLinks(other)}</li>;
      })}</ul>:<p>No directly connected records in this selection. This is not evidence of absence or noncompliance.</p>}
    </div>:!node?<p className="pn-note">No admitted records match the selected scope. Change the filters to explore other evidence.</p>:null}
    {overview&&investigationGraph&&<p className="pn-note"><a href={preserveInvestigationScope(hash,routeHref({page:'regulation',q:'',jurisdiction:'',record:''}))??hash}>Investigate regulatory exposure</a></p>}
    {fullCanvas&&<aside className="pn-evidence" aria-label="Evidence and scope"><strong>What this graph includes</strong>
      <p>Counts describe source records and reference dossiers, not unique products. Lines show documented evidence, not ownership, shipment routes or regulatory applicability. No line means no verified link in this view, not that a relationship does not exist. The connection layer changes lines only; it does not hide source records.</p>
      <a href={preserveInvestigationScope(hash,routeHref({page:'regulation',q:'',jurisdiction:'',record:''}))??hash}>Investigate regulatory exposure</a></aside>}
    {(!overview||showRecords)&&<footer className="pn-footer">Product 360 connections are evidence relationships, not a regulatory determination. For historical reagent composition and jurisdiction-specific source research, open Regulatory exposure.</footer>}
  </section>;
}

function ScopeSummary({nodes,links,route,scoped=false}:{nodes:number;links:number;route:NetworkFilters;scoped?:boolean}){
  return <div className="pn-summary" aria-live="polite"><strong>{number(nodes)} evidence {nodes===1?'node':'nodes'}</strong><span>{number(links)} documented {links===1?'link':'links'}</span><span>{route.jurisdiction?'Source jurisdiction: '+route.jurisdiction:'All source jurisdictions'}{route.q?' · search matches and direct neighbors':''}{scoped?' · within the investigation selection':''}</span></div>;
}
