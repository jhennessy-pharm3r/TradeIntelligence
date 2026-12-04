import {dashboardScopeHref} from './dashboard-route.ts';
import type {Route} from './model.ts';
import type {EvidenceNode,NodeKind,Product360Graph} from './product-360.ts';

const groups=[
  {kind:'catalogue-ref',label:'Catalogue references'},
  {kind:'application',label:'FDA decisions and applications'},
  {kind:'device-id',label:'Device identifiers (UDI)'},
  {kind:'international-register',label:'International register entries'},
  {kind:'listing-ref',label:'FDA listing reference tokens'},
  {kind:'reported-ref',label:'Labeler-reported references'},
] as const satisfies readonly {kind:NodeKind;label:string}[];

export type PortfolioEntry={node:EvidenceNode;editionLabels:string[]};
export type PortfolioGroup={kind:typeof groups[number]['kind'];label:string;entries:PortfolioEntry[]};

/** Browse only existing Product 360 anchors; do not infer product families or party lineage. */
export function portfolioIndex(graph:Product360Graph,jurisdiction:string):PortfolioGroup[]{
  const visible=(node:EvidenceNode)=>!jurisdiction||node.jurisdiction===jurisdiction;
  return groups.map(group=>{
    const entries=[...graph.nodes.values()].flatMap(node=>{
      if(!node.anchor||node.kind!==group.kind)return [];
      const edges=(graph.adjacency.get(node.id)??[]).map(e=>({kind:e.kind,target:graph.nodes.get(e.from===node.id?e.to:e.from)!}));
      if(!visible(node)&&!(node.kind==='catalogue-ref'&&edges.some(e=>visible(e.target))))return [];
      const editionLabels=[...new Set(edges.flatMap(e=>e.kind==='ref-edition'&&visible(e.target)?[e.target.label]:[]))].sort();
      return [{node,editionLabels}];
    }).sort((a,b)=>a.node.identifier.localeCompare(b.node.identifier)||a.node.label.localeCompare(b.node.label)||a.node.id.localeCompare(b.node.id));
    return {...group,entries};
  }).filter(group=>group.entries.length);
}

export function searchPortfolio(groups:PortfolioGroup[],query:string):PortfolioGroup[]{
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(!terms.length)return groups;
  return groups.map(group=>({...group,entries:group.entries.filter(({node,editionLabels})=>{
    const text=[node.identifier,node.label,node.asFiledParty??'',group.label,...editionLabels].join(' ').toLowerCase();
    return terms.every(term=>text.includes(term));
  })})).filter(group=>group.entries.length);
}

export function productPortfolioHref(route:Route,currentHash:string,identifier:string):string{
  const scoped=dashboardScopeHref({...route,q:identifier,record:''},currentHash);
  const [path,query]=scoped.split('?',2);
  const params=new URLSearchParams(query);
  // A brochure's previously opened source detail must not compete with the newly chosen dossier.
  if(params.has('at-products-observation'))params.delete('at-products-observation');
  return path+(params.size?'?'+params.toString():'');
}
