import {useId,useMemo,useRef,useState} from 'react';
import {linkLabels,nodeLabels,type EvidenceNode,type LinkKind} from './product-360';
import type {NetworkScope} from './product-network';
import {recordRelationshipPage,relationshipPageSize} from './record-relationship-graph';
import './record-relationship-graph.css';

type Props={node:EvidenceNode;scope:NetworkScope;onSelect:(node:EvidenceNode,keyboard:boolean)=>void};
type Selection={nodeId:string;kind:LinkKind|'';page:number};
const zoomLevels=[100,125,150,200] as const;
export function RecordRelationshipGraph({node,scope,onSelect}:Props){
  const [open,setOpen]=useState(false);
  const [selection,setSelection]=useState<Selection>({nodeId:node.id,kind:'',page:0});
  const [zoom,setZoom]=useState(0);
  const frame=useRef<HTMLDivElement>(null);
  const id=useId();
  const request=selection.nodeId===node.id?selection:{nodeId:node.id,kind:'' as const,page:0};
  const data=useMemo(()=>recordRelationshipPage(scope,node.id,request.kind,request.page),[scope,node.id,request.kind,request.page]);
  const choosePage=(page:number,kind=data.kind)=>setSelection({nodeId:node.id,kind,page});
  const resetView=()=>{setZoom(0);frame.current?.scrollTo({left:0,top:0});};
  const range=data.filteredCount?`${data.page*relationshipPageSize+1}–${data.page*relationshipPageSize+data.edges.length} of ${data.filteredCount}`:'0';
  const graphHeight=Math.max(184,data.edges.length*86);
  return <section className="rrg" aria-labelledby={id+'-title'}>
    <div className="rrg-header">
      <div><h5 id={id+'-title'}>Visual relationships</h5><p>See the selected record and the exact records it connects to. Select a connected record to follow its evidence.</p></div>
      <button type="button" aria-expanded={open} aria-controls={id+'-graph'} onClick={()=>setOpen(v=>!v)}>{open?'Hide relationship graph':'Show relationship graph'}</button>
    </div>
    <div id={id+'-graph'} hidden={!open}>
      {open&&(!data.directCount?<p>No direct links in the current selection. Other source records may still exist.</p>:<>
        <div className="rrg-controls">
          <label>Relationship type<select value={data.kind} onChange={e=>choosePage(0,e.currentTarget.value as LinkKind|'')}>
            <option value="">All documented links ({data.directCount})</option>
            {data.kinds.map(kind=><option value={kind} key={kind}>{linkLabels[kind]}</option>)}
          </select></label>
          <div className="rrg-zoom" aria-label="Diagram zoom">
            <button type="button" aria-label="Zoom out relationship graph" disabled={zoom===0} onClick={()=>setZoom(z=>Math.max(0,z-1))}>−</button>
            <span aria-live="polite">{zoomLevels[zoom]}%</span>
            <button type="button" aria-label="Zoom in relationship graph" disabled={zoom===zoomLevels.length-1} onClick={()=>setZoom(z=>Math.min(zoomLevels.length-1,z+1))}>+</button>
            <button type="button" onClick={resetView}>Reset view</button>
          </div>
        </div>
        <div className="rrg-paging" aria-live="polite"><span>Showing {range} direct links</span><div>
          <button type="button" aria-label="Previous relationship links" disabled={data.page===0} onClick={()=>choosePage(data.page-1)}>Previous</button>
          <button type="button" aria-label="Next relationship links" disabled={data.page+1>=data.pages} onClick={()=>choosePage(data.page+1)}>Next</button>
        </div></div>
        <p className="rrg-help">Scroll or use arrow keys in the diagram to pan. Zoom for more room. Lines represent documented evidence, not ownership, shipments or product equivalence. The full relationship list and source links are below.</p>
        <div ref={frame} className="rrg-frame" role="region" aria-label="Record relationship diagram; scroll to pan" tabIndex={0}>
          <div className="rrg-board" style={{width:zoomLevels[zoom]+'%',minWidth:(560*zoomLevels[zoom]/100)+'px',height:graphHeight}}>
            <svg className="rrg-lines" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {data.edges.map(({edge,node:other},i)=>{
                const y=600*(i+.5)/data.edges.length;
                return <path key={edge.kind+':'+other.id} d={`M360 300 C420 300 440 ${y} 500 ${y}`} vectorEffect="non-scaling-stroke" data-edge-kind={edge.kind}/>;
              })}
            </svg>
            <div className="rrg-center"><span>Selected record</span><strong>{node.label}</strong><small>{nodeLabels[node.kind]} · {node.identifier}</small></div>
            <div className="rrg-neighbors" style={{gridTemplateRows:`repeat(${data.edges.length},minmax(0,1fr))`}}>
              {data.edges.map(({edge,node:other})=><button className="rrg-neighbor" key={edge.kind+':'+other.id} type="button"
                aria-label={'Explore connected record '+other.label+' · '+other.identifier+' · '+linkLabels[edge.kind]}
                data-related-node={other.id} data-relationship-kind={edge.kind}
                onClick={e=>onSelect(other,e.detail===0)}>
                <span>{linkLabels[edge.kind]}</span><strong title={other.label}>{other.label}</strong><small>{nodeLabels[other.kind]} · {other.identifier}</small>
              </button>)}
            </div>
          </div>
        </div>
      </>)}
    </div>
  </section>;
}
