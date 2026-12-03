import {useEffect,useLayoutEffect,useRef,type MouseEvent,type ReactNode,type RefObject} from 'react';
import {PageHeading} from './ApplicationShell';
import {
  isPublicWorkspace,parsePublicWorkspace,publicWorkspaceEntries,publicWorkspaceOpenerKey,
  publicWorkspaceReturn,publicWorkspaceUrl,publicWorkspaces,type PublicWorkspace,type WorkspaceOrigin,
} from './public-workspaces.ts';

const stateKey='tradePublicEvidenceWorkspace';
type WorkspaceTicket={workspace:PublicWorkspace;opener:string;id:string;side:'origin'|'workspace'};
const allowedOrigins:readonly WorkspaceOrigin[]=['products','regulation','evidence'];
const knownOpener=(workspace:PublicWorkspace,key:unknown)=>allowedOrigins.some(origin=>
  publicWorkspaceOpenerKey(origin,workspace)===key && key!=='');
function readTicket(state:unknown):WorkspaceTicket|undefined{
  if(!state||typeof state!=='object')return;
  const x=(state as Record<string,unknown>)[stateKey];
  if(!x||typeof x!=='object')return;
  const row=x as Partial<WorkspaceTicket>;
  if(!isPublicWorkspace(row.workspace)||!knownOpener(row.workspace,row.opener)||
     typeof row.id!=='string'||!/^[\w-]{5,128}$/.test(row.id)||
     (row.side!=='origin'&&row.side!=='workspace'))return;
  return row as WorkspaceTicket;
}
const routeChanged=(oldURL:string,newURL:string)=>
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL}));

function openPublicWorkspace(event:MouseEvent<HTMLAnchorElement>,origin:WorkspaceOrigin,workspace:PublicWorkspace){
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  const before=new URL(window.location.href);
  const after=new URL(publicWorkspaceUrl(before.href,workspace),before);
  const opener=publicWorkspaceOpenerKey(origin,workspace);
  if(!opener||after.origin!==before.origin||after.pathname!==before.pathname||after.search)return;
  const ticket:WorkspaceTicket={
    workspace,opener,side:'origin',id:crypto.randomUUID?.()??('entry-'+Date.now().toString(36)),
  };
  try{
    history.replaceState({...history.state,[stateKey]:ticket},'');
    history.pushState({[stateKey]:{...ticket,side:'workspace'}},'',after.href);
  }catch{return;}
  event.preventDefault();
  routeChanged(before.href,after.href);
}

/** Scope the native Back recovery to history entries created by the two public workspaces. */
export function usePublicWorkspaceFocus(workspace:PublicWorkspace|null,title:RefObject<HTMLHeadingElement|null>){
  const previous=useRef<PublicWorkspace|null>(null);
  const activeUrl=useRef(window.location.href);
  useEffect(()=>{
    const remember=()=>{activeUrl.current=window.location.href;};
    const onPop=(event:PopStateEvent)=>{
      const ticket=readTicket(event.state);
      const before=new URL(activeUrl.current);const after=new URL(window.location.href);
      if(!ticket||before.href===after.href||before.search===after.search)return;
      const arrived= parsePublicWorkspace(after.hash);
      const departing= parsePublicWorkspace(before.hash);
      if((ticket.side==='workspace'&&arrived===ticket.workspace)||
         (ticket.side==='origin'&&departing===ticket.workspace))routeChanged(before.href,after.href);
    };
    window.addEventListener('hashchange',remember);
    window.addEventListener('popstate',onPop);
    return()=>{window.removeEventListener('hashchange',remember);window.removeEventListener('popstate',onPop);};
  },[]);
  useLayoutEffect(()=>{
    const prior=previous.current;
    previous.current=workspace;
    if(workspace){
      const clean=publicWorkspaceUrl(window.location.href,workspace);
      if(clean!==window.location.href){
        history.replaceState(history.state,'',clean);
        activeUrl.current=window.location.href;
      }
      if(prior!==workspace)title.current?.focus();
      return;
    }
    const ticket=readTicket(history.state);
    if(prior&&ticket?.workspace===prior&&ticket.side==='origin')
      document.querySelector<HTMLElement>('[data-public-workspace-opener="'+ticket.opener+'"]')?.focus();
  },[workspace,title]);
}

export function PublicWorkspaceLinks({page,enabled}:{page:WorkspaceOrigin;enabled:readonly PublicWorkspace[]}){
  const entries=publicWorkspaceEntries(page).filter(workspace=>enabled.includes(workspace));
  if(!entries.length)return null;
  return <nav aria-label="Public research workspaces" className="public-workspace-links">
    {entries.map(workspace=><a className="atlas-view-link" key={workspace}
      data-public-workspace-opener={publicWorkspaceOpenerKey(page,workspace)}
      href={publicWorkspaceUrl(window.location.href,workspace)} rel="noreferrer"
      onClick={event=>openPublicWorkspace(event,page,workspace)}>{publicWorkspaces[workspace].title}</a>)}
  </nav>;
}
function cleanReturn(workspace:PublicWorkspace){
  const target=new URL(publicWorkspaceUrl(window.location.href,workspace),window.location.href);
  target.hash=publicWorkspaceReturn(workspace);
  return target.href;
}
export function PublicWorkspacePanel({workspace,title,peerEnabled,children}:{workspace:PublicWorkspace;title:RefObject<HTMLHeadingElement|null>;peerEnabled:boolean;children:ReactNode}){
  const info=publicWorkspaces[workspace];
  return <>
    <PageHeading kicker="PUBLIC RESEARCH WORKSPACE" title={info.title} description={info.intro} titleRef={title} focusable>
      <a className="atlas-view-link" href={cleanReturn(workspace)} rel="noreferrer">
        {workspace==='material-assessment'?'Return to Products & materials':'Return to Regulatory exposure'}
      </a> {peerEnabled&&<a className="atlas-view-link" rel="noreferrer" href={publicWorkspaceUrl(window.location.href,workspace==='material-assessment'?'regulatory-sources':'material-assessment')}>
        {workspace==='material-assessment'?'Browse regulatory source coverage':'Open public material examples'}
      </a>}
    </PageHeading>
    {children}
  </>;
}
