import {useEffect,useLayoutEffect,useRef,type MouseEvent,type ReactNode,type RefObject} from 'react';
import {PageHeading} from './ApplicationShell';
import {navigatePublicWorkspace,readWorkspaceTicket,notifyWorkspaceRoute,restorePublicWorkspaceOpener} from './public-workspace-history';
import {
  parsePublicWorkspace,publicWorkspaceEntries,publicWorkspaceOpenerKey,
  publicWorkspaceReturn,publicWorkspaceUrl,publicWorkspaces,type PublicWorkspace,type WorkspaceOrigin,
} from './public-workspaces.ts';

function openPublicWorkspace(event:MouseEvent<HTMLAnchorElement>,origin:WorkspaceOrigin,workspace:PublicWorkspace){
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  if(navigatePublicWorkspace(workspace,publicWorkspaceOpenerKey(origin,workspace)))event.preventDefault();
}

/** Scope the native Back recovery to history entries created by the two public workspaces. */
export function usePublicWorkspaceFocus(workspace:PublicWorkspace|null,title:RefObject<HTMLHeadingElement|null>){
  const previous=useRef<PublicWorkspace|null>(null);
  const activeUrl=useRef(window.location.href);
  useEffect(()=>{
    const remember=()=>{activeUrl.current=window.location.href;};
    const onPop=(event:PopStateEvent)=>{
      const ticket=readWorkspaceTicket(event.state);
      const before=new URL(activeUrl.current);const after=new URL(window.location.href);
      if(!ticket||before.href===after.href||before.search===after.search)return;
      const arrived= parsePublicWorkspace(after.hash);
      const departing= parsePublicWorkspace(before.hash);
      if((ticket.side==='workspace'&&arrived===ticket.workspace)||
         (ticket.side==='origin'&&departing===ticket.workspace))notifyWorkspaceRoute(before.href,after.href);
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
    const ticket=readWorkspaceTicket(history.state);
    if(prior&&ticket?.workspace===prior&&ticket.side==='origin')
      restorePublicWorkspaceOpener(ticket);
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
        {workspace==='material-assessment'?'Browse regulatory source coverage':'Investigate Stago material evidence'}
      </a>}
    </PageHeading>
    {children}
  </>;
}
