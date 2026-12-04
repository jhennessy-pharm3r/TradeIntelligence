import {linkLabels,nodeLabels,type EvidenceEdge,type EvidenceNode,type LinkKind} from './product-360';
import {relationshipMeaning} from './product-network';
import './product-record-neighborhood.css';

type Connection={edge:EvidenceEdge;node:EvidenceNode};
type Props={selected:EvidenceNode;connections:readonly Connection[];jurisdiction:string;onSelect:(node:EvidenceNode,keyboard:boolean)=>void};
const displayLimit=6;
// The projection needs an index label, not material/component or document contents.
const title=(node:EvidenceNode)=>node.kind==='material'?'Indexed material evidence':
  node.kind==='document'?'Indexed document evidence':node.label;

export function ProductRecordNeighborhood({selected,connections,jurisdiction,onSelect}:Props){
  const nodes=new Map<string,{node:EvidenceNode;kinds:Set<LinkKind>}>();
  for(const {edge,node} of connections){
    const current=nodes.get(node.id)??{node,kinds:new Set<LinkKind>()};
    current.kinds.add(edge.kind);
    nodes.set(node.id,current);
  }
  const neighbors=[...nodes.values()].sort((a,b)=>a.node.id<b.node.id?-1:a.node.id>b.node.id?1:0);
  const shown=neighbors.slice(0,displayLimit);
  const duplicateNames=new Map<string,number>();
  const name=(node:EvidenceNode)=>title(node)+' · '+node.identifier;
  for(const {node} of neighbors)duplicateNames.set(name(node),(duplicateNames.get(name(node))??0)+1);
  const positions=new Map<string,number>();
  return <details className="prn-neighborhood">
    <summary><strong>Record neighborhood</strong> <span>{neighbors.length} direct {neighbors.length===1?'record':'records'}</span></summary>
    <p>One step from the selected record · {jurisdiction?'Source jurisdiction: '+jurisdiction:'All source jurisdictions'}. These links describe evidence, not product equivalence, shipments or regulatory applicability.</p>
    {shown.length?<><div className="prn-tree">
      <div className="prn-center"><small>Selected record</small><strong>{title(selected)}</strong><span>{nodeLabels[selected.kind]} · {selected.identifier}</span></div>
      <ol className="prn-branches" aria-label="Direct neighboring records">{shown.map(({node,kinds})=>{
        const label=name(node),position=(positions.get(label)??0)+1;
        positions.set(label,position);
        const ordinal=(duplicateNames.get(label)??0)>1?' · record '+position:'';
        return <li key={node.id}>
          <button type="button" onClick={event=>onSelect(node,event.detail===0)} aria-label={'Select '+label+ordinal}>
            <strong>{title(node)}</strong><span>{nodeLabels[node.kind]} · {node.identifier}{ordinal}</span>
          </button>
          {[...kinds].sort().map(kind=><p key={kind}><b>{linkLabels[kind]}:</b> {relationshipMeaning[kind][0]}</p>)}
        </li>;
      })}</ol>
    </div><p className="prn-count">Showing {shown.length} of {neighbors.length} direct {neighbors.length===1?'record':'records'} across {connections.length} documented {connections.length===1?'link':'links'}. Use the complete relationship list below for source details.</p></>:<p>No direct records are visible in this evidence scope.</p>}
  </details>;
}
