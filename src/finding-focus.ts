import {useCallback,useLayoutEffect,useRef,type MouseEvent} from 'react';
import {parseRoute,routeHref,type Route} from './model';

const stateKey='tradeIntelligenceFindingOpener';
type Opener = {from:string; to:string; key:string};
type Pending = {opener:Opener; oldUrl:string; newUrl:string};

function entryOpener(routeKey:string):Opener|undefined {
  const value=window.history.state?.[stateKey] as Partial<Opener>|undefined;
  if(value?.to===routeKey&&typeof value.from==='string'&&typeof value.key==='string') {
    return {from:value.from,to:routeKey,key:value.key};
  }
}

function focusLink(root:HTMLElement|null,key:string,target:string) {
  const matches=Array.from(root?.querySelectorAll<HTMLAnchorElement>('a[data-finding-opener]')??[])
    .filter(link=>link.dataset.findingOpener===key&&routeHref(parseRoute(link.hash))===target&&
      link.getClientRects().length>0&&
      getComputedStyle(link).visibility==='visible'&&!link.closest('[inert]'));
  if(matches.length!==1)return false;
  matches[0].focus();
  return document.activeElement===matches[0];
}

export function useFindingFocus(route:Route, detailId:string|undefined, ready:boolean, facility:boolean) {
  const mainNode=useRef<HTMLElement>(null);
  const detailNode=useRef<HTMLElement>(null);
  const findingsHeading=useRef<HTMLHeadingElement>(null);
  const pending=useRef<Pending|undefined>(undefined);
  const previous=useRef<{record:string; listKey:string; facility:boolean; opener?:Opener}|undefined>(undefined);
  const routeKey=routeHref(route);
  const listKey=routeHref({...route,record:''});

  const onFindingLink=(event:MouseEvent<HTMLElement>)=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
       !(event.target instanceof Element))return;
    const anchor=event.target.closest<HTMLAnchorElement>('a[data-finding-opener]');
    if(!anchor||(anchor.target&&anchor.target!=='_self')||anchor.hasAttribute('download'))return;
    const from=new URL(window.location.href);
    const to=new URL(anchor.href);
    if(to.origin!==from.origin||to.pathname!==from.pathname||to.search!==from.search||!to.hash.startsWith('#/'))return;
    const target=parseRoute(to.hash);
    if(!target.record||to.href===from.href)return;
    pending.current={oldUrl:from.href,newUrl:to.href,
      opener:{from:routeHref(parseRoute(from.hash)),to:routeHref(target),key:anchor.dataset.findingOpener!}};
  };

  // Attach the opener to the actual history entry, not just the destination hash:
  // multiple links may open the same finding, and Back/Forward must distinguish them.
  const rememberFindingOpener=useCallback((event:HashChangeEvent)=>{
    const clicked=pending.current;
    pending.current=undefined;
    if(clicked?.oldUrl===event.oldURL&&clicked.newUrl===event.newURL&&clicked.newUrl===location.href) {
      try {
        window.history.replaceState({...window.history.state,[stateKey]:clicked.opener},'');
      } catch {
        // The hash navigation still works if history metadata cannot be stored.
      }
    }
  },[]);

  useLayoutEffect(()=>{
    if(!ready)return;
    const old=previous.current;
    previous.current={record:route.record,listKey,facility,opener:entryOpener(routeKey)};
    if(detailId) {
      detailNode.current?.focus();
    } else if(!route.record&&old?.record&&!old.facility&&(listKey===old.listKey||routeKey===old.opener?.from)) {
      if(old.opener?.from===routeKey&&focusLink(mainNode.current,old.opener.key,old.opener.to))return;
      if(!focusLink(mainNode.current,'finding:'+old.record,routeHref({...route,record:old.record})))findingsHeading.current?.focus();
    }
  },[routeKey,listKey,route.record,detailId,ready,facility]);

  return {mainNode,detailNode,findingsHeading,onFindingLink,rememberFindingOpener};
}
