import {networkNeighbors,type NetworkScope} from './product-network.ts';
import type {LinkKind} from './product-360.ts';

export const relationshipPageSize=6;

/** A bounded view of the same scoped graph. Never expands through a neighbor
 * or creates edges from a shared name, geography or category. */
export function recordRelationshipPage(scope:NetworkScope,id:string,requestedKind:LinkKind|'',requestedPage:number){
  const present=scope.nodes.some(n=>n.id===id);
  const direct=present?networkNeighbors(scope,id):[];
  const kinds=[...new Set(direct.map(x=>x.edge.kind))].sort();
  const kind:LinkKind|''=requestedKind&&kinds.includes(requestedKind)?requestedKind:'';
  const filtered=direct.filter(x=>!kind||x.edge.kind===kind).sort((a,b)=>
    a.node.label.localeCompare(b.node.label,'en')||a.node.id.localeCompare(b.node.id,'en')||a.edge.kind.localeCompare(b.edge.kind,'en'));
  const pages=Math.max(1,Math.ceil(filtered.length/relationshipPageSize));
  const page=Math.max(0,Math.min(pages-1,Number.isSafeInteger(requestedPage)?requestedPage:0));
  return {kinds,kind,page,pages,edges:filtered.slice(page*relationshipPageSize,(page+1)*relationshipPageSize),directCount:direct.length,filteredCount:filtered.length};
}
