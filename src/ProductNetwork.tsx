import {useId,useMemo,useState} from 'react';
import {buildProduct360,linkLabels,nodeLabels,type EvidenceNode} from './product-360';
import {networkGroups,nodeGroup,networkScope,networkNeighbors,dossierHref,relationshipMeaning,type NetworkGroup} from './product-network';
import {routeHref,type Release,type Route} from './model';
import './product-network.css';

const number=(n:number)=>n.toLocaleString('en-US');
const groupName=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![1];
const groupDescription=(id:NetworkGroup)=>networkGroups.find(g=>g[0]===id)![2];
const center=(id:NetworkGroup)=>{
  const i=networkGroups.findIndex(g=>g[0]===id);
  return {x:50+100*(i%3),y:50+100*Math.floor(i/3)};
};
const pageSize=8;

export function ProductNetwork({release,route}:{release:Release;route:Route}){
  const heading=useId();
  const graph=useMemo(()=>buildProduct360(release),[release]);
  const scope=useMemo(()=>networkScope(graph,route),[graph,route.q,route.jurisdiction]);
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
  const choose=(next:NetworkGroup,id='')=>{setGroup(next);setSelected(id);setSearch('');const index=scope.buckets.get(next)!.findIndex(n=>n.id===id);setOffset(Math.max(0,Math.floor(index/pageSize)*pageSize));};
  const recordLinks=(n:EvidenceNode)=>{
    const dossier=dossierHref(n,route);
    return <div className="pn-actions">{n.href&&<a href={n.href} aria-label={'Open source reader for '+n.label+' '+n.identifier}>Open source record</a>}
      {dossier&&<a href={dossier} aria-label={'Open matching Product 360 dossiers for '+n.identifier}>Open Product 360</a>}
      {!n.href&&!dossier&&<span>No separate source record verified.</span>}</div>;
  };
  return <section className="pn-workspace" aria-labelledby={heading}>
    <header className="pn-heading"><div><p className="pn-kicker">Connected product intelligence</p><h3 id={heading}>Explore the Stago evidence network</h3>
      <p>Choose a record type, then a record, to see how it connects to other evidence. Follow the links to the full source details.</p></div>
      <a className="pn-primary" href={routeHref({page:'regulation',q:'',jurisdiction:'',record:''})}>Investigate regulatory exposure</a></header>
    <div className="pn-summary" aria-live="polite"><strong>{number(scope.nodes.length)} evidence nodes</strong><span>{number(scope.edges.length)} documented links</span><span>{route.jurisdiction?'Source jurisdiction: '+route.jurisdiction:'All source jurisdictions'}{route.q?' · search matches and direct neighbors':''}</span></div>
    <p className="pn-note">These are source records and reference dossiers, not a count of unique products. Lines show existing documented connections only; a missing line is not proof that no relationship exists.</p>
    <div className="pn-layout">
      <div className="pn-map">
        <svg viewBox="0 0 300 300" preserveAspectRatio="none" className="pn-lines" aria-hidden="true" focusable="false">
          {scope.connections.filter(e=>e.from!==e.to).map(e=>{
            const a=center(e.from),b=center(e.to),highlight=e.from===active||e.to===active;
            return <line key={e.from+':'+e.to} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={highlight?'#197e72':'#9db4b7'} strokeWidth={Math.min(3.5,0.7+Math.log10(e.count+1))} strokeOpacity={highlight?0.9:0.55}/>;
          })}
        </svg>
        <div className="pn-clusters" aria-label="Evidence record types">{networkGroups.map(([id,label])=>{
          const count=scope.buckets.get(id)!.length;
          return <button key={id} type="button" className={'pn-node pn-'+id} aria-pressed={active===id} disabled={!count} onClick={()=>choose(id)}><strong>{number(count)}</strong><span>{label}</span></button>;
        })}</div>
        <p className="pn-note">Lines join record categories only when a source-backed link exists. Thicker lines represent more links; internal links within a category remain in the record details.</p>
      </div>
      <div className="pn-browser">
        <h4>{groupName(active)}</h4><p>{groupDescription(active)}</p>
        <label>Find within this record type<input type="search" value={search} onChange={e=>{setSearch(e.currentTarget.value);setOffset(0);setSelected('');}} placeholder="Name or identifier"/></label>
        <div className="pn-page"><span>{records.length?number(start+1)+'–'+number(start+page.length)+' of '+number(records.length):'No matching records'}</span><div><button type="button" disabled={!start} onClick={()=>{setOffset(Math.max(0,start-pageSize));setSelected('')}}>Previous</button><button type="button" disabled={start+pageSize>=records.length} onClick={()=>{setOffset(start+pageSize);setSelected('')}}>Next</button></div></div>
        <ul className="pn-records">{page.map(n=><li key={n.id}><button type="button" aria-pressed={node?.id===n.id} onClick={()=>setSelected(n.id)}><b>{n.label}</b><small>{nodeLabels[n.kind]} · {n.identifier}</small></button></li>)}</ul>
      </div>
    </div>
    {node?<div className="pn-detail" aria-live="polite">
      <div className="pn-kicker">Selected evidence record</div><h4>{node.label}</h4>
      <dl className="pn-fields"><div><dt>Record type</dt><dd>{nodeLabels[node.kind]}</dd></div><div><dt>Identifier</dt><dd>{node.identifier}</dd></div><div><dt>Source jurisdiction</dt><dd>{node.jurisdiction??'Not assigned'}</dd></div>{node.asFiledParty&&<div><dt>Reported party</dt><dd>{node.asFiledParty}</dd></div>}{node.date&&<div><dt>Source event date</dt><dd>{node.date}</dd></div>}</dl>
      <p className="pn-locator">Source: {node.locator}</p>{recordLinks(node)}
      <h5>Why these records are connected ({number(related.length)})</h5>
      {related.length?<ul className="pn-connections">{related.map(({edge,node:other})=>{
        const [meaning,limit]=relationshipMeaning[edge.kind];
        return <li key={edge.kind+':'+other.id}><button className="pn-textbutton" type="button" onClick={()=>choose(nodeGroup[other.kind],other.id)}>{other.label} · {other.identifier}</button><p><b>{linkLabels[edge.kind]}:</b> {meaning}</p><p className="pn-limit">Limit: {limit}</p>{recordLinks(other)}</li>;
      })}</ul>:<p>No directly connected records in this selection. This is not evidence of absence or noncompliance.</p>}
    </div>:<p className="pn-note">No admitted records match the selected scope. Change the filters to explore other evidence.</p>}
    <footer className="pn-footer">Product 360 connections are evidence relationships, not a regulatory determination. For historical reagent composition and jurisdiction-specific source research, open Regulatory exposure.</footer>
  </section>;
}
