import {useEffect,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {CRS,circleMarker,geoJSON,latLngBounds,layerGroup,map as makeMap,polygon,polyline,tooltip,type Map as LeafletMap,type Polygon as LeafletPolygon,type LayerGroup} from 'leaflet';
import type {Feature,FeatureCollection,MultiPolygon,Polygon} from 'geojson';
import {visibleContextLabels} from './context-labels';
import {regionalContextInView,regionalContextZoom,type RegionalContextKind} from './regional-context';
import type {AtlasPoint} from './mapped-address-atlas';
import world from './world-boundaries.json' with {type:'json'};

type CountryProps={country:string|null};
type WorldShape=Feature<Polygon|MultiPolygon,CountryProps>;
const worldGeometry=world as FeatureCollection<Polygon|MultiPolygon,CountryProps>;
const worldFrame=latLngBounds([-76,-177],[83,177]);
const noFill='#e5ecec';
const standardLine='#879f9f';

type Props={countries:ReadonlySet<string>;country:string;color:string;onSelect:(country:string)=>void;
  expanded:boolean;workspace:boolean;regional:boolean;points:AtlasPoint[];address:string;onAddressSelect:(id:string)=>void;
  labelledBy:string;describedBy:string};

type Engine={map:LeafletMap;features:Map<string,LeafletPolygon>;points:LayerGroup;labels:LayerGroup};
const maxZoom=11,pointContextZoom=5.25;
const contextStyle:Record<RegionalContextKind,{color:string;weight:number;dashArray?:string}>={
  region:{color:'#83908c',weight:1.15,dashArray:'3 5'},
  river:{color:'#6395aa',weight:1.2},
  lake:{color:'#89aeba',weight:1},
};
export function AtlasMap({countries,country,color,onSelect,expanded,workspace,regional,points,address,onAddressSelect,labelledBy,describedBy}:Props){
  const host=useRef<HTMLDivElement>(null);
  const state=useRef<Engine>(null);
  const live=useRef({onSelect,countries,onAddressSelect});
  const [viewport,setViewport]=useState({zoom:0,lat:0,lng:0});
  const [mapAvailable,setMapAvailable]=useState(true);
  const context=useRef<{update:()=>void}|null>(null);
  const regionalEnabled=useRef(regional);
  useEffect(()=>{regionalEnabled.current=regional;context.current?.update();},[regional]);

  useEffect(()=>{live.current={onSelect,countries,onAddressSelect};},[onSelect,countries,onAddressSelect]);

  useEffect(()=>{
    if(!host.current)return;
    let map:LeafletMap|undefined,observer:ResizeObserver|undefined;
    try{
      const engine=makeMap(host.current,{
        crs:CRS.EPSG4326,zoomControl:false,attributionControl:false,maxBounds:[[-91,-200],[91,200]],
        scrollWheelZoom:false,keyboard:false,boxZoom:false,minZoom:-2,maxZoom,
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
      const tooltipPane=engine.getPane('tooltipPane');
      if(tooltipPane)tooltipPane.style.zIndex='640';
      // Reference labels can be redrawn after the focused address tooltip.
      // A separate, higher pane keeps evidence above labels regardless of DOM order.
      const evidenceTooltipPane=engine.createPane('atlasEvidenceTooltip');
      evidenceTooltipPane.style.zIndex='650';
      evidenceTooltipPane.style.pointerEvents='none';
      const baseDetail=engine.createPane('atlasRegional');
      baseDetail.style.zIndex='410';
      baseDetail.style.pointerEvents='none';
      const pointPane=engine.createPane('atlasEvidencePoint');
      pointPane.style.zIndex='420';
      const regionalLayers=layerGroup().addTo(engine);
      const labels=layerGroup().addTo(engine), addressLayers=layerGroup().addTo(engine);
      state.current={map:engine,features,points:addressLayers,labels};
      const drawContext=()=>{
        const size=engine.getSize();
        labels.clearLayers();
        for(const item of visibleContextLabels(engine.getZoom(),size.x,size.y,(lat,lon)=>engine.latLngToContainerPoint([lat,lon]))){
          const node=document.createElement('span');
          node.textContent=item.name;
          node.setAttribute('aria-hidden','true');
          tooltip({permanent:true,direction:'center',interactive:false,opacity:1,
            className:'atlas-context-label atlas-context-'+item.kind})
            .setLatLng([item.lat,item.lon]).setContent(node).addTo(labels);
        }
      };
      const drawRegional=()=>{
        regionalLayers.clearLayers();
        if(!regionalEnabled.current)return;
        const b=engine.getBounds();
        for(const row of regionalContextInView(engine.getZoom(),{west:b.getWest(),east:b.getEast(),south:b.getSouth(),north:b.getNorth()})){
          const opts={...contextStyle[row.kind],interactive:false,pane:'atlasRegional',className:'atlas-reference-'+row.kind};
          const ll=row.paths.map(path=>path.map(([lon,lat]):[number,number]=>[lat,lon]));
          const shape=row.kind==='lake'?polygon(ll,{...opts,fillColor:'#bfdae2',fillOpacity:0.9}):polyline(ll,opts);
          shape.addTo(regionalLayers);
          shape.getElement()?.setAttribute('aria-hidden','true');
        }
      };
      context.current={update:drawRegional};
      const observe=()=>{
        const centre=engine.getCenter();
        setViewport({zoom:engine.getZoom(),lat:Math.round(centre.lat),lng:Math.round(centre.lng)});
        drawContext();
        drawRegional();
      };
      engine.on('moveend resize',observe);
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
    return ()=>{context.current=null;observer?.disconnect();if(state.current){state.current.map.remove();state.current=null;}};
  },[]);

  useEffect(()=>{
    const engine=state.current;
    if(!engine)return;
    for(const [key,feature] of engine.features){
      const enabled=countries.has(key);
      feature.getElement()?.classList.toggle('atlas-map-selectable',enabled);
      feature.setStyle({
        fillColor:enabled&&points.length===0?color:noFill,fillOpacity:enabled&&points.length===0?(country&&country!==key?0.47:0.9):1,
        color:enabled?(key===country?'#162f36':'#345760'):standardLine,weight:enabled?(key===country?3:1.4):0.8,
      });
    }
  },[countries,country,color,points.length]);

  useEffect(()=>{
    const engine=state.current;
    if(!engine)return;
    const focusedPoint=document.activeElement?.getAttribute('data-atlas-address');
    engine.points.clearLayers();
    for(const p of points){
      const selected=p.id===address;
      const mark=circleMarker([p.latitude,p.longitude],{
        radius:selected?10:7,color:'#5b3126',fillColor:'#bd674c',weight:selected?3:2,
        fillOpacity:1,pane:'atlasEvidencePoint',className:'atlas-address-point',bubblingMouseEvents:false,
      }).addTo(engine.points);
      const node=mark.getElement();
      node?.setAttribute('data-atlas-address',p.id);
      const content=document.createElement('span');
      const headline=document.createElement('strong');
      headline.textContent=p.label;
      const agency=document.createElement('span');
      agency.textContent='Mapped business address only · '+p.publisher;
      content.append(headline,agency);
      mark.bindTooltip(content,{pane:'atlasEvidenceTooltip',direction:'top',offset:[0,-8],opacity:1,className:'atlas-point-tooltip'});
      mark.on('click',()=>live.current.onAddressSelect(p.id));
      node?.setAttribute('tabindex','0');
      node?.setAttribute('role','button');
      node?.setAttribute('aria-label','Select mapped business address: '+p.label);
      if(focusedPoint===p.id&&node instanceof SVGElement)node.focus({preventScroll:true});
      node?.addEventListener('keydown',event=>{
        if(event instanceof KeyboardEvent&&(event.key==='Enter'||event.key===' ')){
          event.preventDefault();live.current.onAddressSelect(p.id);
        }
      });
    }
  },[points,address]);

  useEffect(()=>{
    const map=state.current?.map;
    if(map&&address){
      const focus=points.find(p=>p.id===address);
      if(focus)map.setView([focus.latitude,focus.longitude],Math.max(pointContextZoom,map.getZoom()),{animate:false});
    }
  },[address,points]);

  const move=(x:number,y:number)=>state.current?.map.panBy([x,y],{animate:false});
  const zoom=(value:number)=>{const map=state.current?.map;if(map)map.setZoom(map.getZoom()+value,{animate:false});};
  const fit=()=>{
    const engine=state.current;
    if(!engine)return;
    if(points.length===1){
      const p=points[0];engine.map.setView([p.latitude,p.longitude],pointContextZoom,{animate:false});return;
    }
    const bounds=latLngBounds([]);
    for(const [key,shape] of engine.features){
      if(country?key===country:countries.has(key))bounds.extend(shape.getBounds());
    }
    if(bounds.isValid())engine.map.fitBounds(bounds,{padding:[16,16],maxZoom:5,animate:false});
  };
  const zoomForDetail=()=>{const map=state.current?.map;if(map&&map.getZoom()<regionalContextZoom)map.setZoom(regionalContextZoom,{animate:false});};
  const reset=()=>state.current?.map.fitBounds(worldFrame,{padding:[10,10],animate:false});
  const keydown=(e:ReactKeyboardEvent<HTMLDivElement>)=>{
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
      tabIndex={mapAvailable?0:-1} onKeyDown={keydown}
      onFocus={()=>{if(workspace)state.current?.map.scrollWheelZoom.enable();}}
      onBlur={()=>state.current?.map.scrollWheelZoom.disable()} data-atlas-zoom={viewport.zoom} data-atlas-center={`${viewport.lat},${viewport.lng}`}/>
    {mapAvailable?<div className="atlas-map-actions" aria-label="Map viewport controls">
      <button type="button" aria-label="Zoom in" onClick={()=>zoom(0.5)} disabled={viewport.zoom>=maxZoom}>+</button>
      <button type="button" aria-label="Zoom out" onClick={()=>zoom(-0.5)} disabled={viewport.zoom<=-2}>−</button>
      <button type="button" onClick={fit} disabled={!hasMappedRows}>Fit to cohort</button>
      <button type="button" onClick={reset}>Reset map</button>
      {regional&&<button type="button" onClick={zoomForDetail}>Zoom to see regional detail</button>}
    </div>:<p role="status">Map unavailable. The country controls and evidence table remain usable.</p>}
  </div>;
}
