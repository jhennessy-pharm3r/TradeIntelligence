import {useLayoutEffect,useRef,type MouseEvent,type RefObject} from 'react';
import {parseRoute,routeHref,type Route} from './model';

const stateKey='stagoProductRelatedDossier';
type Ticket={id:string;opener:string;from:string;to:string};
type Entry={arrival?:Ticket;departure?:Ticket};
function readTicket(value:unknown):Ticket|undefined{
  if(!value||typeof value!=='object')return;
  const t=value as Partial<Ticket>;
  if(typeof t.id!=='string'||typeof t.opener!=='string'||typeof t.from!=='string'||typeof t.to!=='string'||
    !t.id||!t.opener||t.from===t.to)return;
  for(const hash of [t.from,t.to]){
    const route=parseRoute(hash);
    if(!hash.startsWith('#/products?')||route.page!=='products'||!route.q||route.record)return;
  }
  return t as Ticket;
}
function entry():Entry{
  const value=history.state?.[stateKey] as Partial<Entry>|undefined;
  return {arrival:readTicket(value?.arrival),departure:readTicket(value?.departure)};
}
function same(a:Ticket|undefined,b:Ticket|undefined){
  return !!a&&!!b&&a.id===b.id&&a.opener===b.opener&&a.from===b.from&&a.to===b.to;
}

/** Focus only for an actual related-dossier history transition. Keep incoming
 * and outgoing tickets separate so a chain of dossier visits can unwind. */
export function useRelatedDossierFocus(hash:string,route:Route,showingDossier:boolean,
  panel:RefObject<HTMLElement|null>,title:RefObject<HTMLHeadingElement|null>){
  const previous=useRef<{hash:string;entry:Entry}|undefined>(undefined);
  const routeKey=routeHref(route);
  useLayoutEffect(()=>{
    if(hash!==location.hash||routeKey!==routeHref(parseRoute(hash)))return;
    const old=previous.current,now=entry();
    previous.current={hash,entry:now};
    if(!old||old.hash===hash||!showingDossier)return;
    const arrival=now.arrival,departure=now.departure;
    if(arrival&&hash===arrival.to&&old.hash===arrival.from&&same(arrival,old.entry.departure)){
      title.current?.focus();return;
    }
    if(departure&&hash===departure.from&&old.hash===departure.to&&same(departure,old.entry.arrival)){
      const links=Array.from(panel.current?.querySelectorAll<HTMLAnchorElement>('a[data-product-related-opener]')??[]);
      const matching=links.filter(a=>a.dataset.productRelatedOpener===departure.opener&&a.hash===departure.to&&a.getClientRects().length);
      if(matching.length===1)matching[0].focus();
    }
  },[hash,routeKey,showingDossier,panel,title]);

  return (event:MouseEvent<HTMLAnchorElement>,opener:string)=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const anchor=event.currentTarget,from=new URL(location.href),to=new URL(anchor.href);
    if(from.hash!==hash||from.origin!==to.origin||from.pathname!==to.pathname||from.search!==to.search||
      (anchor.target&&anchor.target!=='_self')||anchor.hasAttribute('download'))return;
    const id=crypto.randomUUID?.()??('related-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
    const ticket=readTicket({id,opener,from:from.hash,to:to.hash});
    if(!ticket)return;
    const origin={...entry(),departure:ticket};
    try{
      history.replaceState({...history.state,[stateKey]:origin},'');
      history.pushState({[stateKey]:{arrival:ticket}},'',to.href);
    }catch{return;}
    previous.current={hash:from.hash,entry:origin};
    event.preventDefault();
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from.href,newURL:to.href}));
  };
}
