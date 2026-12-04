import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {parseRoute,routeHref,type Route} from './model';

const stateKey='tradeProductListingFocus';
const directorySearch='at-stago-registration-directory-search';
const keyPattern=/^listing-ref:[1-9]\d{0,9}:(\d{5}):listing:(registration-index-\d{4})$/;
type Ticket={id:string;opener:string;side:'origin'|'listing'};

function ticket(state:unknown):Ticket|undefined{
 const value=(state as Record<string,Partial<Ticket>>|null)?.[stateKey];
 if(typeof value?.id==='string'&&/^[\w-]{5,100}$/.test(value.id)&&
    typeof value.opener==='string'&&keyPattern.test(value.opener)&&
    (value.side==='origin'||value.side==='listing'))return value as Ticket;
}

function exactListing(hash:string,opener:string){
 const match=keyPattern.exec(opener);
 const [path,query,...extra]=hash.split('?');
 if(!match||path!=='#/products'||!query||extra.length)return false;
 const params=new URLSearchParams(query);
 return params.getAll('country').length===1&&params.get('country')==='US'&&
   params.getAll(directorySearch).length===1&&params.get(directorySearch)===match[2]&&
   params.getAll('q').length<=1&&[...params.keys()].every(key=>key==='country'||key===directorySearch||key==='q');
}

/** Presentation-only history for an exact filed listing token -> listing-table link. */
export function useProductListingFocus(route:Route){
 const hash=useAnalyticalHash();
 const panel=useRef<HTMLElement>(null);
 const previous=useRef<Ticket|undefined>(undefined);
 const routeKey=routeHref(route);
 useLayoutEffect(()=>{
  // The analytical hash and the Products search state can notify separately.
  if(hash!==location.hash||routeKey!==routeHref(parseRoute(hash)))return;
  const prior=previous.current,current=ticket(history.state);
  previous.current=current;
  if(prior?.side!=='listing'||current?.side!=='origin'||prior.id!==current.id||prior.opener!==current.opener)return;
  const links=Array.from(panel.current?.querySelectorAll<HTMLAnchorElement>('a[data-product-listing-opener]')??[]);
  const matching=links.filter(link=>link.dataset.productListingOpener===current.opener&&exactListing(link.hash,current.opener)&&link.getClientRects().length);
  if(matching.length===1)matching[0].focus();
 },[hash,routeKey]);

 const follow=(event:MouseEvent<HTMLAnchorElement>,opener:string)=>{
  if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const anchor=event.currentTarget,from=new URL(location.href),to=new URL(anchor.href);
  const source=parseRoute(from.hash),key=keyPattern.exec(opener);
  if(!key||source.page!=='products'||source.record||source.q!==key[1]||
     (source.jurisdiction!==''&&source.jurisdiction!=='US')||
     (anchor.target&&anchor.target!=='_self')||anchor.hasAttribute('download')||
     from.origin!==to.origin||from.pathname!==to.pathname||from.search!==to.search||
     from.href===to.href||!exactListing(to.hash,opener))return;
  const id=crypto.randomUUID?.()??('entry-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
  const destination:Ticket={id,opener,side:'listing'};
  try{
   history.replaceState({...history.state,[stateKey]:{id,opener,side:'origin'} satisfies Ticket},'');
   history.pushState({[stateKey]:destination},'',to.href);
  }catch{return;} // The exact anchor still works without a focus ticket.
  event.preventDefault();
  previous.current=destination;
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from.href,newURL:to.href}));
 };
 return {panel,follow};
}
