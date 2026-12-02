import {useLayoutEffect,useState,type MouseEvent,type RefObject} from 'react';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {parseRoute} from './model';
import type {MdallScope} from './mdall-policy';
import {admittedMdallBridgeId,canadianLicenceReferenceHref,canonicalMdallReturnHref} from './mdall-licence-bridge';

const stateKey='tradeIntelligenceMdallLicenceBridge';
const arrivedEvent='trade-intelligence:mdall-reference-arrived';
type Entry={id:string; ticket:string; side:'products'|'reference'};
const normalClick=(e:MouseEvent<HTMLAnchorElement>)=>!e.defaultPrevented&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey;
function entry(state:unknown):Entry|undefined{
  const row=(state as Record<string,Partial<Entry>>|null)?.[stateKey];
  if(row&&typeof row.id==='string'&&canonicalMdallReturnHref(row.id)&&
    typeof row.ticket==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(row.ticket)&&
    (row.side==='products'||row.side==='reference'))return row as Entry;
}
function mark(value:Entry){
  try{history.replaceState({...history.state,[stateKey]:value},'');return true;}catch{return false;}
}
function remember(event:MouseEvent<HTMLAnchorElement>,id:string){
  if(!normalClick(event)||event.currentTarget.hash!==canadianLicenceReferenceHref)return;
  const origin=new URL(location.href),to=new URL(event.currentTarget.href);
  const ticket=crypto.randomUUID?.()??(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  if(!mark({id,ticket,side:'products'}))return;
  // Raw origin is used only to validate this native transition, never written to bridge history state.
  const finish=(change:HashChangeEvent)=>{
    if(change.oldURL!==origin.href||change.newURL!==to.href||location.href!==to.href)return;
    if(mark({id,ticket,side:'reference'}))window.dispatchEvent(new Event(arrivedEvent));
  };
  window.addEventListener('hashchange',finish,{once:true});
}

export function MdallLicenceReferenceLink({scope}:{scope:MdallScope}){
  const hash=useAnalyticalHash();
  const id=admittedMdallBridgeId(scope,parseRoute(hash));
  if(!id)return null;
  return <p><a data-mdall-licence-bridge={id} href={canadianLicenceReferenceHref}
    onClick={event=>remember(event,id)}>Compare Canadian device and establishment record types</a>.{' '}
    This general reference does not evaluate this device or establish a company’s establishment licence.</p>;
}

export function useMdallLicenceReferenceReturn(title:RefObject<HTMLHeadingElement|null>){
  const hash=useAnalyticalHash();
  const [reference,setReference]=useState<Entry>();
  useLayoutEffect(()=>{
    if(hash!==canadianLicenceReferenceHref)return;
    const receive=()=>{
      const saved=entry(history.state);
      if(location.hash!==canadianLicenceReferenceHref||saved?.side!=='reference'){
        setReference(undefined);return;
      }
      title.current?.focus();setReference(saved);
    };
    receive();
    window.addEventListener(arrivedEvent,receive);
    return ()=>window.removeEventListener(arrivedEvent,receive);
  },[hash,title]);

  const current=entry(history.state);
  const active=hash===canadianLicenceReferenceHref&&reference?.side==='reference'&&
    current?.side==='reference'&&current.ticket===reference.ticket?reference:undefined;
  useLayoutEffect(()=>{
    if(!active)return;
    const restore=(event:PopStateEvent)=>{
      const target=entry(event.state), route=parseRoute(location.hash);
      if(!target||target.side!=='products'||target.ticket!==active.ticket||target.id!==active.id||
        route.page!=='products'||route.record!==active.id)return;
      const destination=location.href;
      // popstate can precede a paint before hashchange has committed the Products detail.
      // Restore focus after that exact native transition, not on the still-mounted reference.
      window.addEventListener('hashchange',changed=>{
        if(changed.newURL!==destination||new URL(changed.oldURL).hash!==canadianLicenceReferenceHref)return;
        requestAnimationFrame(()=>{
          if(location.href!==destination||entry(history.state)?.ticket!==active.ticket)return;
          const links=Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-mdall-licence-bridge]'));
          const opener=links.find(link=>link.dataset.mdallLicenceBridge===active.id&&link.hash===canadianLicenceReferenceHref);
          opener?.focus();
        });
      },{once:true});
    };
    // Capture native Back before the reference unmounts; ordinary routes have no marker.
    window.addEventListener('popstate',restore,true);
    return ()=>window.removeEventListener('popstate',restore,true);
  },[active]);
  if(active)return {href:canonicalMdallReturnHref(active.id)!,
    goBack:(e:MouseEvent<HTMLAnchorElement>)=>{
      if(!normalClick(e)||location.hash!==canadianLicenceReferenceHref||entry(history.state)?.ticket!==active.ticket)return;
      e.preventDefault();history.back();
    }};
}
