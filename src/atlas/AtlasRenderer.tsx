import {useEffect,useState} from 'react';
import {AtlasMap,type AtlasMapProps} from './AtlasMap';
import {OnlineAtlasMap} from './OnlineAtlasMap';
import {ATLAS_MODE_KEY} from './basemap-policy';

function preferredOffline(){try{return localStorage.getItem(ATLAS_MODE_KEY)==='offline';}catch{return false;}}
function store(offline:boolean){try{localStorage.setItem(ATLAS_MODE_KEY,offline?'offline':'online');}catch{/* preference remains session-local */}}
export function AtlasRenderer({mapFirst=false,...props}:AtlasMapProps&{mapFirst?:boolean}){
  const [offline,setOffline]=useState(()=>preferredOffline());
  const [failure,setFailure]=useState(()=>navigator.onLine?'':'Network offline; using bundled geography.');
  const localOnly=props.localPlaces.length>0;
  const useOffline=offline||!!failure||localOnly;
  useEffect(()=>{
    const goOffline=()=>setFailure('Network offline; using bundled geography.');
    window.addEventListener('offline',goOffline);
    return ()=>window.removeEventListener('offline',goOffline);
  },[]);
  const modeControl=<div className="atlas-renderer-switch">
      {useOffline?<><span aria-live="polite">{localOnly?'Bundled settlement-context view':failure||'Offline basemap · bundled geography'}</span>
        <button type="button" disabled={localOnly} onClick={()=>{store(false);setOffline(false);setFailure('');}}>Use detailed online map</button></>:
        <button type="button" onClick={()=>{store(true);setOffline(true);}}>Use offline map</button>}
    </div>;
  return <>
    {!mapFirst&&modeControl}
    {useOffline?<AtlasMap {...props} containerResizeOnly={mapFirst}/>:<OnlineAtlasMap props={props} onFailure={setFailure}/>}
    {mapFirst&&modeControl}
  </>;
}
