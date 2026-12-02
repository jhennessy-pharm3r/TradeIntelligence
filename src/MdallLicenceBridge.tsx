import {useLayoutEffect,type MouseEvent,type RefObject} from 'react';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {parseRoute} from './model';
import type {MdallScope} from './mdall-policy';
import {admittedMdallBridgeId,canadianLicenceReferenceHref,canonicalMdallReturnHref} from './mdall-licence-bridge';

const stateKey='tradeIntelligenceMdallLicenceBridge';
type Entry={id:string; ticket:string; side:'products'|'reference'};
const normalClick=(e:MouseEvent<HTMLAnchorElement>)=>!e.defaultPrevented&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey;
function entry(state:unknown):Entry|undefined{
  const row=(state as Record<string,Partial<Entry>>|null)?.[stateKey];
  if(row&&typeof row.id==='string'&&canonicalMdallReturnHref(row.id)&&
    typeof row.ticket==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(row.ticket)&&
    (row.side==='products'||row.side==='reference'))return row as Entry;
}
function cleanDocumentHref(hash:string){
  const url=new URL(location.origin);
  // Set the path on our own origin so even a path starting with // cannot become another host.
  url.pathname=location.pathname;
  url.hash=hash;
  return url.href;
}
function notifyHashRoute(from:string,to:string){
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from,newURL:to}));
}
function followReference(event:MouseEvent<HTMLAnchorElement>,id:string){
  const to=cleanDocumentHref(canadianLicenceReferenceHref);
  if(!normalClick(event)||event.currentTarget.href!==to)return;
  const from=location.href;
  const ticket=crypto.randomUUID?.()??(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  try{
    history.replaceState({...history.state,[stateKey]:{id,ticket,side:'products'} satisfies Entry},'');
    // A native hash assignment would carry the old document query. This is still a
    // same-document entry, but its address and mechanically shared href are both clean.
    history.pushState({[stateKey]:{id,ticket,side:'reference'} satisfies Entry},'',to);
  }catch{
    return; // The clean anchor remains a safe generic navigation if history is unavailable.
  }
  event.preventDefault();
  notifyHashRoute(from,to);
}

export function MdallLicenceReferenceLink({scope}:{scope:MdallScope}){
  const hash=useAnalyticalHash();
  const id=admittedMdallBridgeId(scope,parseRoute(hash));
  useLayoutEffect(()=>{
    const source=entry(history.state);
    if(!id||!location.search||source?.side!=='products'||source.id!==id)return;
    const localEntry=location.href;
    const forward=(event:PopStateEvent)=>{
      const compare=entry(event.state);
      const destination=cleanDocumentHref(canadianLicenceReferenceHref);
      if(compare?.side==='reference'&&compare.id===source.id&&compare.ticket===source.ticket&&location.href===destination){
        // Cross-query same-document traversals don't emit a native hashchange.
        notifyHashRoute(localEntry,destination);
      }
    };
    window.addEventListener('popstate',forward,true);
    return ()=>window.removeEventListener('popstate',forward,true);
  },[hash,id]);
  if(!id)return null;
  return <p><a data-mdall-licence-bridge={id} rel="noreferrer" href={cleanDocumentHref(canadianLicenceReferenceHref)}
    onClick={event=>followReference(event,id)}>Compare Canadian device and establishment record types</a>.{' '}
    This general reference does not evaluate this device or establish a company’s establishment licence.</p>;
}

export function useMdallLicenceReferenceReturn(title:RefObject<HTMLHeadingElement|null>){
  const hash=useAnalyticalHash();
  const current=entry(history.state);
  const active=hash===canadianLicenceReferenceHref&&!location.search&&current?.side==='reference'?current:undefined;
  useLayoutEffect(()=>{
    if(!active)return;
    title.current?.focus();
    const restore=(event:PopStateEvent)=>{
      const target=entry(event.state), route=parseRoute(location.hash);
      if(!target||target.side!=='products'||target.ticket!==active.ticket||target.id!==active.id||
        route.page!=='products'||route.record!==active.id)return;
      const destination=location.href;
      const restoreOpener=()=>requestAnimationFrame(()=>{
        if(location.href!==destination||entry(history.state)?.ticket!==active.ticket)return;
        const links=Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-mdall-licence-bridge]'));
        const opener=links.find(link=>link.dataset.mdallLicenceBridge===active.id&&link.hash===canadianLicenceReferenceHref);
        opener?.focus();
      });
      if(location.search){
        // Native Back restores the prior full URL but omits hashchange when its outer query differs.
        notifyHashRoute(cleanDocumentHref(canadianLicenceReferenceHref),destination);
        restoreOpener();
      }else{
        window.addEventListener('hashchange',changed=>{
          if(changed.newURL===destination&&new URL(changed.oldURL).hash===canadianLicenceReferenceHref)restoreOpener();
        },{once:true});
      }
    };
    // Capture native Back before the reference unmounts; ordinary routes have no marker.
    window.addEventListener('popstate',restore,true);
    return ()=>window.removeEventListener('popstate',restore,true);
  },[active?.id,active?.ticket,title]);
  if(active)return {href:cleanDocumentHref(canonicalMdallReturnHref(active.id)!),
    goBack:(e:MouseEvent<HTMLAnchorElement>)=>{
      if(!normalClick(e)||location.hash!==canadianLicenceReferenceHref||entry(history.state)?.ticket!==active.ticket)return;
      e.preventDefault();history.back();
    }};
}
