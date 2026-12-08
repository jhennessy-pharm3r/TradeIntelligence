import {useCallback,useRef,useState} from 'react';
import type {Route} from './model.ts';

export type SearchNavigation={route:Route;draft:string|null};

export function restoreSearchRoute(previous:SearchNavigation,next:Route):SearchNavigation{
  if(next.q===previous.route.q&&next.page===previous.route.page&&
     next.jurisdiction===previous.route.jurisdiction&&next.record===previous.route.record&&
     next.twRegister===previous.route.twRegister)return previous;
  // A draft can survive country, tab or record changes that keep the committed query.
  return {route:next,draft:next.q===previous.route.q?previous.draft:null};
}

export function useEvidenceSearchRoute(initialRoute:()=>Route){
  const [navigation,setNavigation]=useState<SearchNavigation>(()=>({route:initialRoute(),draft:null}));
  const route=navigation.route;
  // One stable editable element; route changes do not detach it or refocus it.
  const searchInput=useRef<HTMLInputElement>(null);
  const setRoute=useCallback((next:Route)=>{
    setNavigation(old=>restoreSearchRoute(old,next));
  },[]);
  const setDraft=useCallback((draft:string|null)=>{
    setNavigation(old=>({...old,draft:draft===old.route.q?null:draft}));
  },[]);

  return {route,setRoute,searchText:navigation.draft??route.q,setDraft,searchInput};
}
