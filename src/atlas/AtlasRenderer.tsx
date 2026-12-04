import {useEffect,useState} from 'react';
import {AtlasMap,type AtlasMapProps} from './AtlasMap';
import {ATLAS_MODE_KEY} from './basemap-policy';

type OnlineAtlas=typeof import('./OnlineAtlasMap').OnlineAtlasMap;
let readyOnline:OnlineAtlas|undefined;
let onlineJob:Promise<OnlineAtlas>|undefined;
let onlineBundleUnavailable=false;
function loadDetailedAtlas(){
  if(!onlineJob){
    onlineJob=import('./OnlineAtlasMap').then(module=>readyOnline=module.OnlineAtlasMap);
    // A failed CSS preload can be memoized by the browser/bundler. Reload the
    // same scoped document rather than mounting the renderer without its CSS.
    void onlineJob.catch(()=>{onlineBundleUnavailable=true;});
  }
  return onlineJob;
}
function preferredOffline(){try{return localStorage.getItem(ATLAS_MODE_KEY)==='offline';}catch{return false;}}
function store(offline:boolean){try{localStorage.setItem(ATLAS_MODE_KEY,offline?'offline':'online');}catch{/* preference remains session-local */}}
export function AtlasRenderer({mapFirst=false,...props}:AtlasMapProps&{mapFirst?:boolean}){
  const [offline,setOffline]=useState(()=>preferredOffline());
  const [failure,setFailure]=useState(()=>navigator.onLine?'':'Network offline; using bundled geography.');
  const [bundleFailed,setBundleFailed]=useState(()=>onlineBundleUnavailable);
  const [Detailed,setDetailed]=useState<OnlineAtlas|undefined>(()=>readyOnline);
  const localOnly=props.localPlaces.length>0;
  const useOffline=offline||!!failure||localOnly||bundleFailed;
  useEffect(()=>{
    const goOffline=()=>setFailure('Network offline; using bundled geography.');
    window.addEventListener('offline',goOffline);
    return ()=>window.removeEventListener('offline',goOffline);
  },[]);
  useEffect(()=>{
    if(useOffline||Detailed)return;
    let active=true;
    loadDetailedAtlas().then(panel=>{
      if(active)setDetailed(()=>panel);
    }).catch(()=>{
      if(active)setBundleFailed(true);
    });
    return ()=>{active=false;};
  },[useOffline,Detailed]);
  const reloadRequired=bundleFailed&&!localOnly;
  const switchMode=()=>{
    if(useOffline){
      store(false);
      if(reloadRequired){window.location.reload();return;}
      setOffline(false);setFailure('');setBundleFailed(onlineBundleUnavailable);
    }else{store(true);setOffline(true);}
  };
  // Keep one native control across mode and failure states so the user's
  // keyboard focus stays on their map choice when the renderer changes.
  const modeControl=<div className="atlas-renderer-switch">
      {useOffline&&<span aria-live="polite">{localOnly?'Bundled settlement-context view':bundleFailed?'Detailed basemap could not load; showing bundled geography.':failure||'Offline basemap · bundled geography'}</span>}
      <button type="button" disabled={localOnly} onClick={switchMode}>
        {!useOffline?'Use offline map':reloadRequired?'Reload to try detailed online map':'Use detailed online map'}
      </button>
    </div>;
  return <>
    {!mapFirst&&modeControl}
    {useOffline?<AtlasMap {...props}/>:Detailed?<Detailed props={props} onFailure={setFailure}/>:
      <div className={`atlas-map atlas-map-vector${props.expanded?' atlas-map-expanded':''}`} role="region"
        aria-labelledby={props.labelledBy} aria-describedby={props.describedBy} aria-busy="true">
        <p role="status">Loading detailed basemap…</p>
      </div>}
    {mapFirst&&modeControl}
  </>;
}
