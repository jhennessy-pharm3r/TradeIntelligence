export const publicWorkspaces={
  'material-assessment':{
    title:'Material exposure assessment',
    intro:'Review documented Stago historical material evidence and the facts missing for a product-specific assessment. This workspace does not assess privately supplied materials or make permit or compliance determinations.',
  },
  'regulatory-sources':{
    title:'Regulatory source coverage',
    intro:'See which official public sources were reviewed, what they can support, and which coverage and reuse gaps remain.',
  },
} as const;
export type PublicWorkspace=keyof typeof publicWorkspaces;
export const isPublicWorkspace=(value:unknown):value is PublicWorkspace=>
  typeof value==='string'&&Object.hasOwn(publicWorkspaces,value);
export const publicWorkspaceHash=(workspace:PublicWorkspace)=>'#/'+workspace;
export function parsePublicWorkspace(hash:string):PublicWorkspace|null{
  const [path]=hash.split('?',1);
  const name=path.startsWith('#/')?path.slice(2):'';
  return isPublicWorkspace(name)?name:null;
}
/** Public links allow only a workspace path. Do not inherit either search namespace. */
export function publicWorkspaceUrl(current:string,workspace:PublicWorkspace){
  try {
    const url=new URL(current);
    if(url.protocol!=='https:'&&url.protocol!=='http:')return publicWorkspaceHash(workspace);
    url.username='';
    url.password='';
    url.search='';
    url.hash=publicWorkspaceHash(workspace);
    return url.href;
  }catch{return publicWorkspaceHash(workspace);}
}
export type WorkspaceOrigin='products'|'regulation'|'evidence';
const entryWorkspaces:Record<WorkspaceOrigin,readonly PublicWorkspace[]>={
  products:['material-assessment'],
  regulation:['material-assessment','regulatory-sources'],
  evidence:['regulatory-sources'],
};
export function publicWorkspaceEntries(page:string):readonly PublicWorkspace[]{
  return Object.hasOwn(entryWorkspaces,page)?entryWorkspaces[page as WorkspaceOrigin]:[];
}
export const publicWorkspaceOpenerKey=(origin:WorkspaceOrigin,workspace:PublicWorkspace)=>
  publicWorkspaceEntries(origin).includes(workspace)?origin+'-'+workspace:'';
const returnFrom:Record<PublicWorkspace,WorkspaceOrigin>={
  'material-assessment':'products','regulatory-sources':'regulation',
};
export const publicWorkspaceReturn=(workspace:PublicWorkspace)=>'#/'+returnFrom[workspace];
