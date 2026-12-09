import {useCallback,useLayoutEffect,useRef,type MouseEvent} from 'react';
import {parseRoute,routeHref,type Route} from './model';

const stateKey='tradeIntelligenceFindingHistory';
let nextSequence=0;
const newEntryId=()=>crypto.randomUUID?.()??Date.now().toString(36)+'-'+(++nextSequence).toString(36);
type Opener = {from:string; fromEntry:string; to:string; key:string; heading?:string};
type FindingEntry = {id:string; opener?:Opener};
type Pending = {opener:Opener; oldUrl:string; newUrl:string};

function readFindingEntry():FindingEntry|undefined {
  const entry=window.history.state?.[stateKey] as FindingEntry|undefined;
  if(typeof entry?.id==='string')return entry;
}

function writeFindingEntry(entry:FindingEntry) {
  try {
    window.history.replaceState({...window.history.state,[stateKey]:entry},'');
    return entry;
  } catch {
    // The hash navigation still works if history metadata cannot be stored.
  }
}

function focusLink(root:HTMLElement|null,key:string,target:string,restoreDisclosure=false) {
  const matches=Array.from(root?.querySelectorAll<HTMLAnchorElement>('a[data-finding-opener]')??[])
    .filter(link=>link.dataset.findingOpener===key&&routeHref(parseRoute(link.hash))===target);
  const visible=(link:HTMLAnchorElement)=>link.getClientRects().length>0&&
    getComputedStyle(link).visibility==='visible'&&!link.closest('[inert]')&&!link.closest('details:not([open])');
  const visibleMatches=matches.filter(visible);
  if(visibleMatches.length===1){
    visibleMatches[0].focus();
    return document.activeElement===visibleMatches[0];
  }
  // Only an exact, remembered history opener may restore opt-in disclosures.
  // Do not open arbitrary hidden/inert elements or ambiguous matches.
  if(!restoreDisclosure||visibleMatches.length||matches.length!==1)return false;
  const link=matches[0];
  if(link.closest('[inert]'))return false;
  const closed:HTMLDetailsElement[]=[];
  for(let node=link.parentElement;node&&node!==root;node=node.parentElement){
    if(node instanceof HTMLDetailsElement&&!node.open)closed.push(node);
  }
  if(!closed.length||closed.some(d=>!d.hasAttribute('data-restore-finding-disclosure')))return false;
  for(const d of closed)d.open=true;
  if(visible(link)){
    link.focus();
    if(document.activeElement===link)return true;
  }
  for(const d of closed)d.open=false;
  return false;
}

export function useFindingFocus(route:Route, detailId:string|undefined, ready:boolean, facility:boolean) {
  const mainNode=useRef<HTMLElement>(null);
  const detailNode=useRef<HTMLElement>(null);
  const findingsHeading=useRef<HTMLHeadingElement>(null);
  const pending=useRef<Pending|undefined>(undefined);
  const previous=useRef<{routeKey:string; record:string; listKey:string; facility:boolean; opener?:Opener}|undefined>(undefined);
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
    const heading=anchor.dataset.findingDestination;
    if((!target.record&&!heading)||to.href===from.href)return;
    const origin=readFindingEntry()??writeFindingEntry({id:newEntryId()});
    if(!origin)return;
    const sourceRoute=parseRoute(from.hash);
    const opener:Opener={from:routeHref(sourceRoute),fromEntry:origin.id,to:routeHref(target),
      key:anchor.dataset.findingOpener!,heading};
    // A source row can be opened and immediately followed by Back, before
    // its native hashchange dispatches. Bind that exact opener when creating
    // the history entry, as with opt-in disclosures, not after navigation.
    const publishedSourceRow=sourceRoute.page==='evidence'&&target.page==='evidence'&&
      opener.key.startsWith('analytics:source:');
    if(heading||publishedSourceRow||anchor.closest('details[data-restore-finding-disclosure]')){
      try{
        window.history.pushState({[stateKey]:{id:newEntryId(),opener}},'',to.href);
      }catch{
        // Native navigation remains available if History API is unavailable.
        pending.current={oldUrl:from.href,newUrl:to.href,opener};
        return;
      }
      event.preventDefault();
      pending.current=undefined;
      window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:from.href,newURL:to.href}));
      return;
    }
    pending.current={oldUrl:from.href,newUrl:to.href,opener};
  };

  // Attach the opener to the actual history entry, not just the destination hash:
  // multiple links may open the same finding, and Back/Forward must distinguish them.
  const rememberFindingOpener=useCallback((event:HashChangeEvent)=>{
    const clicked=pending.current;
    if(!clicked)return;
    const notifiedClick=event.oldURL===clicked.oldUrl&&event.newURL===clicked.newUrl;
    // A queued hash notification can bring the app to the opener's origin
    // after native navigation has already reached its destination. The caller
    // renders the live URL below, so bind before that detail can accept Back.
    const notifiedOrigin=event.newURL===clicked.oldUrl;
    pending.current=undefined;
    if(clicked.newUrl!==location.href||(!notifiedClick&&!notifiedOrigin))return;
    const entry=writeFindingEntry({id:newEntryId(),opener:clicked.opener});
    // The preceding notification can already have rendered the actual target.
    // Bind the verified metadata to that exact rendered detail if so.
    if(entry&&previous.current?.routeKey===clicked.opener.to) {
      previous.current={...previous.current,opener:clicked.opener};
    }
  },[]);

  useLayoutEffect(()=>{
    if(!ready)return;
    const old=previous.current;
    const entry=readFindingEntry();
    const opener=entry?.opener?.to===routeKey?entry.opener:undefined;
    previous.current={routeKey,record:route.record,listKey,facility,opener};
    const returning=old?.opener;
    const returnToList=!route.record&&old?.record&&!old.facility&&
      (listKey===old.listKey||routeKey===returning?.from);
    // The original history ID, not an identical hash in a different history entry,
    // identifies a return into another open finding.
    if(returning?.from===routeKey&&(returnToList||entry?.id===returning.fromEntry)&&
       focusLink(mainNode.current,returning.key,returning.to,true))return;
    if(opener?.heading){
      const heading=document.getElementById(opener.heading);
      if(heading instanceof HTMLHeadingElement&&mainNode.current?.contains(heading)&&!heading.closest('[inert]')){
        heading.focus();
        if(document.activeElement===heading)return;
      }
    }
    if(detailId) {
      detailNode.current?.focus();
    } else if(returnToList&&!focusLink(mainNode.current,'finding:'+old.record,routeHref({...route,record:old.record}))) {
      findingsHeading.current?.focus();
    }
  },[routeKey,listKey,route.record,detailId,ready,facility]);

  return {mainNode,detailNode,findingsHeading,onFindingLink,rememberFindingOpener};
}
