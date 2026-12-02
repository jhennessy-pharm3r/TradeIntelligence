import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {CRS,geoJSON,latLngBounds,map as makeMap,type Map as LeafletMap,type Polygon as LeafletPolygon} from 'leaflet';
import type {Feature,FeatureCollection,MultiPolygon,Polygon} from 'geojson';
import world from './world-boundaries.json' with {type:'json'};

type CountryProps={country:string|null};
type WorldShape=Feature<Polygon|MultiPolygon,CountryProps>;
const worldGeometry=world as FeatureCollection<Polygon|MultiPolygon,CountryProps>;
const worldFrame=latLngBounds([-76,-177],[83,177]);
const noFill='#e5ecec';
const standardLine='#879f9f';

type Props={countries:ReadonlySet<string>;country:string;color:string;onSelect:(country:string)=>void;
  expanded:boolean;labelledBy:string;describedBy:string};

type Engine={map:LeafletMap;features:Map<string,LeafletPolygon>};
export function AtlasMap({countries,country,color,onSelect,expanded,labelledBy,describedBy}:Props){
  const host=useRef<HTMLDivElement>(null);
  const state=useRef<Engine>(null);
  const live=useRef({onSelect,countries});
  const [viewport,setViewport]=useState({zoom:0,lat:0,lng:0});
  const [mapAvailable,setMapAvailable]=useState(true);

  useEffect(()=>{live.current={onSelect,countries};},[onSelect,countries]);

  useEffect(()=>{
    if(!host.current)return;
    let map:LeafletMap|undefined,observer:ResizeObserver|undefined;
    try{
      const engine=makeMap(host.current,{
        crs:CRS.EPSG4326,zoomControl:false,attributionControl:false,maxBounds:[[-91,-200],[91,200]],
        scrollWheelZoom:false,keyboard:false,boxZoom:false,minZoom:-2,maxZoom:7,
        zoomSnap:0.25,zoomDelta:0.5,inertia:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
      });
      map=engine;
      const features=new Map<string,LeafletPolygon>();
      geoJSON(worldGeometry,{
        interactive:true,
        style:{color:standardLine,fillColor:noFill,fillOpacity:1,weight:0.8},
        onEachFeature:(feature:WorldShape,path)=>{
          const key=feature.properties.country;
          if(!key)return;
          const polygon=path as LeafletPolygon;
          features.set(key,polygon);
          polygon.on('click',()=>{if(live.current.countries.has(key))live.current.onSelect(key);});
        },
      }).addTo(engine);
      state.current={map:engine,features};
      const observe=()=>{
        const centre=engine.getCenter();
        setViewport({zoom:engine.getZoom(),lat:Math.round(centre.lat),lng:Math.round(centre.lng)});
      };
      engine.on('moveend zoomend',observe);
      engine.fitBounds(worldFrame,{padding:[10,10],animate:false});
      // The SVG is attached only after the initial viewport is set.
      for(const [key,shape] of features)shape.getElement()?.setAttribute('data-atlas-country',key);
      observe();
      observer=new ResizeObserver(()=>engine.invalidateSize({animate:false,pan:false}));
      observer.observe(host.current);
    }catch{
      map?.remove();
      state.current=null;
      setMapAvailable(false);
    }
    return ()=>{observer?.disconnect();if(state.current){state.current.map.remove();state.current=null;}};
  },[]);

  useEffect(()=>{
    const engine=state.current;
    if(!engine)return;
    for(const [key,feature] of engine.features){
      const enabled=countries.has(key);
      feature.getElement()?.classList.toggle('atlas-map-selectable',enabled);
      feature.setStyle({
        fillColor:enabled?color:noFill,fillOpacity:enabled?(country&&country!==key?0.47:0.9):1,
        color:enabled?(key===country?'#162f36':'#345760'):standardLine,weight:enabled?(key===country?3:1.4):0.8,
      });
    }
  },[countries,country,color]);

  const move=(x:number,y:number)=>state.current?.map.panBy([x,y],{animate:false});
  const zoom=(value:number)=>{const map=state.current?.map;if(map)map.setZoom(map.getZoom()+value,{animate:false});};
  const fit=()=>{
    const engine=state.current;
    if(!engine)return;
    const bounds=latLngBounds([]);
    for(const [key,shape] of engine.features){
      if(country?key===country:countries.has(key))bounds.extend(shape.getBounds());
    }
    if(bounds.isValid())engine.map.fitBounds(bounds,{padding:[16,16],maxZoom:5,animate:false});
  };
  const reset=()=>state.current?.map.fitBounds(worldFrame,{padding:[10,10],animate:false});
  const keydown=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.target!==e.currentTarget||e.altKey||e.ctrlKey||e.metaKey||(e.shiftKey&&e.key!=='+'))return;
    const action:Record<string,()=>void>={
      ArrowLeft:()=>move(-80,0),ArrowRight:()=>move(80,0),ArrowUp:()=>move(0,-80),ArrowDown:()=>move(0,80),
      '+':()=>zoom(0.5),'=':()=>zoom(0.5),'-':()=>zoom(-0.5),Home:reset,
    };
    if(action[e.key]){e.preventDefault();action[e.key]();}
  };

  const hasMappedRows=country?countries.has(country):countries.size>0;
  return <div className="atlas-canvas">
    <div ref={host} className={'atlas-map'+(expanded?' atlas-map-expanded':'')} role="region"
      aria-labelledby={labelledBy} aria-describedby={describedBy}
      tabIndex={mapAvailable?0:-1} onKeyDown={keydown} data-atlas-zoom={viewport.zoom} data-atlas-center={`${viewport.lat},${viewport.lng}`}/>
    {mapAvailable?<div className="atlas-map-actions" aria-label="Map viewport controls">
      <button type="button" aria-label="Zoom in" onClick={()=>zoom(0.5)} disabled={viewport.zoom>=7}>+</button>
      <button type="button" aria-label="Zoom out" onClick={()=>zoom(-0.5)} disabled={viewport.zoom<=-2}>−</button>
      <button type="button" onClick={fit} disabled={!hasMappedRows}>Fit to cohort</button>
      <button type="button" onClick={reset}>Reset map</button>
    </div>:<p role="status">Map unavailable. The country controls and evidence table remain usable.</p>}
  </div>;
}
