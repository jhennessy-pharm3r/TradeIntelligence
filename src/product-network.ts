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
    "Material observations linked to a reviewed reference or historical FDA review. Components, measured analytes and test samples have distinct roles."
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
  "historical-material": "materials",
  "historical-review": "documents",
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
  "listing-application-subsequent-code": [
    "The listing reports the same application number and an additional product code explicitly declared on the FDA detail page.",
    "An additional code is not a primary-code match, current authorization, ownership, exact commercial variant or shipment evidence."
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
  ],
  "review-historical-material": [
    "The independently reviewed FDA document describes this named reagent family and material in the stated role on the cited page.",
    "A measured analyte or test sample is not an ingredient. Historical evidence does not establish the current formulation, exact catalogue REF or UDI, sourcing, shipments or regulatory applicability."
  ],
  "application-reviewed-document": [
    "The admitted FDA decision and independently reviewed document have the same decision identifier and date.",
    "This does not establish a current application holder, exact product variant or the current composition."
  ]
};

export type NetworkFilters=Pick<Route,'q'|'jurisdiction'>;

/** Read only the network's own scope from the untouched fragment. The shared
 * dashboard route is intentionally unchanged. Reject ambiguity rather than
 * accepting a first value, a repaired value, or an unscoped fallback. */
export function readNetworkFilters(hash:string,allowedJurisdictions:readonly string[]):NetworkFilters|null{
  const queryStart=hash.indexOf('?');
  const query=queryStart<0?'':hash.slice(queryStart+1);
  if(query.includes('?')||query.includes('#'))return null;
  const values:Partial<Record<'q'|'country',string>>={};
  const decode=(part:string)=>decodeURIComponent(part.replace(/\+/g,' '));
  for(const parameter of query.split('&')){
    const equals=parameter.indexOf('=');
    const rawKey=equals<0?parameter:parameter.slice(0,equals);
    let key:string;
    try{key=decode(rawKey);}catch{return null;}
    if(key!=='q'&&key!=='country'){
      // A mistyped case variant must not silently mean "no filter".
      if(/^(?:q|country)$/i.test(key))return null;
      continue;
    }
    if(equals<0||Object.hasOwn(values,key))return null;
    try{values[key]=decode(parameter.slice(equals+1));}catch{return null;}
  }
  const q=values.q?.trim()??'';
  if(values.q!==undefined&&(!q||q.length>160||/[\x00-\x1f\x7f]/.test(values.q)))return null;
  const jurisdiction=values.country??'';
  if(values.country!==undefined&&(!/^[A-Z]{2}$/.test(jurisdiction)||!allowedJurisdictions.includes(jurisdiction)))return null;
  return {q,jurisdiction};
}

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
