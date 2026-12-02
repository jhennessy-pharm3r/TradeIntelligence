import {useCallback,useLayoutEffect,useRef,useState} from 'react';
import type {Route} from './model.ts';

export type SearchNavigation={route:Route;draft:string|null};

export function restoreSearchRoute(previous:SearchNavigation,next:Route):SearchNavigation{
  // A draft can survive country, tab or record changes that keep the committed query.
  return {route:next,draft:next.q===previous.route.q?previous.draft:null};
}

export function useEvidenceSearchRoute(initialRoute:()=>Route){
  const [navigation,setNavigation]=useState<SearchNavigation>(()=>({route:initialRoute(),draft:null}));
  const route=navigation.route;
  const searchInput=useRef<HTMLInputElement>(null);
  const displayedQuery=useRef(route.q);
  const restoreFocusTo=useRef<string|null>(null);
  const setRoute=useCallback((next:Route)=>{
    const input=searchInput.current;
    restoreFocusTo.current=next.q!==displayedQuery.current&&input!==null&&document.activeElement===input?next.q:null;
    setNavigation(old=>restoreSearchRoute(old,next));
  },[]);
  const setDraft=useCallback((draft:string|null)=>{
    setNavigation(old=>({...old,draft:draft===old.route.q?null:draft}));
  },[]);

  useLayoutEffect(()=>{
    displayedQuery.current=route.q;
    const restore=restoreFocusTo.current===route.q;
    restoreFocusTo.current=null;
    // A new committed query uses a new input node. If the old field owned focus,
    // restore only when the browser left focus on the body, not on another control.
    if(restore&&document.activeElement===document.body)searchInput.current?.focus({preventScroll:true});
  },[route.q]);

  return {route,setRoute,searchText:navigation.draft??route.q,setDraft,searchInput};
}
