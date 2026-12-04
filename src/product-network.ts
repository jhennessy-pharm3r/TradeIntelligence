import {routeHref,type Route} from './model.ts';
import type {EvidenceNode,EvidenceEdge,LinkKind,NodeKind,Product360Graph} from './product-360.ts';

export const networkGroups=[
  [
    "catalogue",
    "Catalogue & references",
    "Catalogue entries, editions and reference numbers; not deduplicated commercial products."
  ],
  [
    "udi",
    "Device identifiers (UDI)",
    "Device identities and numbers as filed by their labelers."
  ],
  [
    "international",
    "International registers",
    "Reviewed device registration or licensing records in other jurisdictions."
  ],
  [
    "materials",
    "Material evidence",
    "Material observations explicitly linked to a reviewed reference. Historical reagent evidence remains in Material assessment."
  ],
  [
    "documents",
    "Documents & company roles",
    "Source documents and reported company responsibilities."
  ],
  [
    "applications",
    "FDA applications",
    "Decision and application references; the original applicant may differ from the current holder."
  ],
  [
    "trade",
    "Trade & refusal context",
    "Reported facility-level refusal evidence, not shipments of a particular product."
  ],
  [
    "facilities",
    "FDA establishments",
    "Reported establishment identifiers (FEIs); not necessarily physical operating sites."
  ],
  [
    "listings",
    "FDA device listings",
    "Reported establishment, device name, application and product-code combinations."
  ]
] as const;
export type NetworkGroup=typeof networkGroups[number][0];
export const nodeGroup:Record<NodeKind,NetworkGroup>={
  "catalogue-ref": "catalogue",
  "catalogue-edition": "catalogue",
  "reported-ref": "catalogue",
  "listing-ref": "catalogue",
  "device-id": "udi",
  "international-register": "international",
  "material": "materials",
  "document": "documents",
  "role": "documents",
  "application": "applications",
  "facility-context": "trade",
  "filed-fei": "facilities",
  "listing": "listings"
};
export const relationshipMeaning:Record<LinkKind,readonly [string,string]>={
  "ref-edition": [
    "The catalogue edition contains this reference number.",
    "It does not establish that products in different editions are the same commercial variant."
  ],
  "ref-document": [
    "The indexed document names this reference.",
    "The index is not proof of a current formulation or of every statement in the original document."
  ],
  "ref-role": [
    "The source names this company in a particular role for the reference.",
    "A reported role does not establish legal ownership, a supply agreement or a shipment."
  ],
  "ref-indexed-material": [
    "An indexed document describes a material or component for this reference.",
    "It does not establish the complete or current composition, source country or legal requirement."
  ],
  "di-reported-ref": [
    "The device identifier record reports this catalogue-number string.",
    "The string is not a verified match to a manufacturer catalogue or a different labeler's product."
  ],
  "listing-application-primary-code": [
    "The listing reports the same application number and primary FDA product code as the reviewed decision.",
    "This is not proof of current application ownership, exact SKU equivalence or current authorization."
  ],
  "listing-filed-fei": [
    "The registration and listing source reports this establishment identifier.",
    "It does not prove the current operating location, manufacturing activity or a shipment."
  ],
  "listing-reported-ref": [
    "The reviewed listing label contains this reference token, scoped to the reported establishment.",
    "This does not verify a commercial catalogue match or establish exact SKU identity."
  ],
  "fei-reported-refusal": [
    "The refusal record and establishment dossier share the reported FEI.",
    "This is facility-level evidence, not proof that a selected product was refused or shipped."
  ]
};

/** A read-only view of the existing admitted graph. Source scope is not a
 * destination or a legal applicability filter. Include a jurisdiction-neutral
 * catalogue dossier only when it has an admitted neighbor in that jurisdiction. */
export function networkScope(graph:Product360Graph,route:Pick<Route,'q'|'jurisdiction'>){
  const country=route.jurisdiction;
  const eligible=new Set([...graph.nodes.values()].filter(n=>!country||n.jurisdiction===country||
    (n.kind==='catalogue-ref'&&(graph.adjacency.get(n.id)??[]).some(e=>graph.nodes.get(e.from===n.id?e.to:e.from)?.jurisdiction===country))).map(n=>n.id));
  const q=route.q.trim().toLowerCase();
  const matching=new Set([...graph.nodes.values()].filter(n=>eligible.has(n.id)&&
    (!q||[n.identifier,n.label,n.asFiledParty??''].some(v=>v.toLowerCase().includes(q)))).map(n=>n.id));
  const included=new Set(matching);
  if(q)for(const e of graph.edges){
    if(eligible.has(e.from)&&eligible.has(e.to)&&(matching.has(e.from)||matching.has(e.to))){
      included.add(e.from);included.add(e.to);
    }
  }
  const nodes=[...graph.nodes.values()].filter(n=>included.has(n.id));
  const edges=graph.edges.filter(e=>included.has(e.from)&&included.has(e.to));
  const buckets=new Map<NetworkGroup,EvidenceNode[]>(networkGroups.map(([id])=>[id,[]]));
  for(const n of nodes)buckets.get(nodeGroup[n.kind])!.push(n);
  for(const rows of buckets.values())rows.sort((a,b)=>a.label.localeCompare(b.label,'en')||a.id.localeCompare(b.id,'en'));
  const byPair=new Map<string,{from:NetworkGroup;to:NetworkGroup;count:number}>();
  for(const e of edges){
    const pair=[nodeGroup[graph.nodes.get(e.from)!.kind],nodeGroup[graph.nodes.get(e.to)!.kind]].sort() as [NetworkGroup,NetworkGroup];
    const key=pair.join('|');
    const a=byPair.get(key)??{from:pair[0],to:pair[1],count:0};
    a.count++;byPair.set(key,a);
  }
  return {nodes,edges,buckets,connections:[...byPair.values()]};
}
export type NetworkScope=ReturnType<typeof networkScope>;
export function networkNeighbors(scope:NetworkScope,nodeId:string){
  const byId=new Map(scope.nodes.map(n=>[n.id,n]));
  return scope.edges.filter(e=>e.from===nodeId||e.to===nodeId).map(e=>({edge:e,node:byId.get(e.from===nodeId?e.to:e.from)!}));
}
export function dossierHref(node:EvidenceNode,route:Pick<Route,'jurisdiction'>){
  return node.anchor?routeHref({page:'products',q:node.identifier,jurisdiction:node.jurisdiction??route.jurisdiction,record:''}):null;
}
