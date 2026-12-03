import {isPublicWorkspace,publicWorkspaceOpenerKey,publicWorkspaceUrl,type PublicWorkspace,type WorkspaceOrigin} from './public-workspaces';
const stateKey='tradePublicEvidenceWorkspace';
type WorkspaceTicket={workspace:PublicWorkspace;opener:string;id:string;side:'origin'|'workspace'};
const allowedOrigins:readonly WorkspaceOrigin[]=['products','regulation','evidence'];
const knownOpener=(workspace:PublicWorkspace,key:unknown)=>key==='rail-'+workspace||key==='picker-'+workspace||
  allowedOrigins.some(origin=>publicWorkspaceOpenerKey(origin,workspace)===key&&key!=='');
export function readWorkspaceTicket(state:unknown):WorkspaceTicket|undefined{
  if(!state||typeof state!=='object')return;
  const x=(state as Record<string,unknown>)[stateKey];
  if(!x||typeof x!=='object')return;
  const row=x as Partial<WorkspaceTicket>;
  if(!isPublicWorkspace(row.workspace)||!knownOpener(row.workspace,row.opener)||
     typeof row.id!=='string'||!/^[\w-]{5,128}$/.test(row.id)||
     (row.side!=='origin'&&row.side!=='workspace'))return;
  return row as WorkspaceTicket;
}
export const notifyWorkspaceRoute=(oldURL:string,newURL:string)=>
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL}));
/** All public entries discard both working query namespaces. The ticket does
 * not record the original URL, and navigation remains in this document. */
export function navigatePublicWorkspace(workspace:PublicWorkspace,opener:string):boolean{
  const before=new URL(window.location.href);
  const after=new URL(publicWorkspaceUrl(before.href,workspace),before);
  if(!knownOpener(workspace,opener)||after.origin!==before.origin||after.pathname!==before.pathname||after.search)return false;
  if(after.href===before.href)return true;
  const ticket:WorkspaceTicket={workspace,opener,side:'origin',id:crypto.randomUUID?.()??('entry-'+Date.now().toString(36))};
  try{
    history.replaceState({...history.state,[stateKey]:ticket},'');
    history.pushState({[stateKey]:{...ticket,side:'workspace'}},'',after.href);
  }catch{return false;}
  notifyWorkspaceRoute(before.href,after.href);
  return true;
}
export function restorePublicWorkspaceOpener(ticket:WorkspaceTicket){
  const rail=document.querySelector<HTMLElement>('[data-public-workspace-opener="rail-'+ticket.workspace+'"]');
  const opener=ticket.opener==='picker-'+ticket.workspace?
    document.querySelector<HTMLElement>('[data-public-workspace-picker]'):
    document.querySelector<HTMLElement>('[data-public-workspace-opener="'+ticket.opener+'"]');
  if(opener?.getClientRects().length)opener.focus();
  else rail?.focus();
}
