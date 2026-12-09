import {useEffect,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react';
import {CRS,circleMarker,geoJSON,latLngBounds,layerGroup,map as makeMap,polygon,polyline,tooltip,type Map as LeafletMap,type Polygon as LeafletPolygon,type LayerGroup} from 'leaflet';
import type {Feature,FeatureCollection,MultiPolygon,Polygon} from 'geojson';
import {visibleContextLabels} from './context-labels';
import {regionalContextInView,regionalContextZoom,type RegionalContextKind} from './regional-context';
import type {ReportedOriginContext} from '../stago-history/origin-map-model';
import type {PlaceContext} from './local-place-context';
import type {AtlasPoint} from './mapped-address-atlas';
import world from './world-boundaries.json' with {type:'json'};

type CountryProps={country:string|null};
type WorldShape=Feature<Polygon|MultiPolygon,CountryProps>;
export type AtlasCountryGeometry=FeatureCollection<Polygon|MultiPolygon,CountryProps>;
export const worldGeometry=world as AtlasCountryGeometry;
const worldFrame=latLngBounds([-76,-177],[83,177]);
export function atlasCountryColor(key:string,fallback:string,values?:ReadonlyMap<string,number>){if(!values)return fallback;const max=Math.max(1,...values.values()),t=Math.sqrt((values.get(key)??0)/max);return '#'+[221,239,234].map((v,i)=>Math.round(v+([48,111,112][i]-v)*t).toString(16).padStart(2,'0')).join('');}
const noFill='#e5ecec';
const standardLine='#879f9f';

export type AtlasMapProps={countries:ReadonlySet<string>;country:string;color:string;countryValues?:ReadonlyMap<string,number>;countryGeometry?:AtlasCountryGeometry;reportedOriginContext?:ReportedOriginContext;onSelect:(country:string)=>void;
  expanded:boolean;workspace:boolean;regional:boolean;localPlaces:PlaceContext[];points:AtlasPoint[];address:string;onAddressSelect:(id:string)=>void;
  labelledBy:string;describedBy:string};

type Engine={map:LeafletMap;features:Map<string,LeafletPolygon>;points:LayerGroup;labels:LayerGroup;originLinks:LayerGroup};
const maxZoom=11,pointContextZoom=5.25;
const contextStyle:Record<RegionalContextKind,{color:string;weight:number;dashArray?:string}>={
  region:{color:'#83908c',weight:1.15,dashArray:'3 5'},
  river:{color:'#6395aa',weight:1.2},
  lake:{color:'#89aeba',weight:1},
};
function fitLocal(map:LeafletMap,rows:PlaceContext[],point:AtlasPoint){
  // The local CSS height differs from the standard map; recalculate available pixels before fitting.
  map.invalidateSize({animate:false,pan:false});
  const bounds=latLngBounds([[point.latitude,point.longitude]]);
  for(const row of rows)for(const p of row.polygons)for(const ring of p)for(const [lon,lat] of ring)bounds.extend([lat,lon]);
  map.fitBounds(bounds,{padding:[16,16],maxZoom,animate:false});
}
export function AtlasMap({countries,country,color,countryValues,countryGeometry=worldGeometry,reportedOriginContext,onSelect,expanded,workspace,regional,localPlaces,points,address,onAddressSelect,labelledBy,describedBy}:AtlasMapProps){
  const host=useRef<HTMLDivElement>(null);
  const state=useRef<Engine>(null);
  const live=useRef({onSelect,countries,onAddressSelect,points});
  const [viewport,setViewport]=useState({zoom:0,lat:0,lng:0});
  const [mapAvailable,setMapAvailable]=useState(true);
  const context=useRef<{update:()=>void}|null>(null);
  const local=useRef(localPlaces);
  const priorLocal=useRef(false);
  const regionalEnabled=useRef(regional);
  useEffect(()=>{regionalEnabled.current=regional;local.current=localPlaces;context.current?.update();},[regional,localPlaces]);

  useEffect(()=>{live.current={onSelect,countries,onAddressSelect,points};},[onSelect,countries,onAddressSelect,points]);

  useEffect(()=>{
    if(!host.current)return;
    let map:LeafletMap|undefined,observer:ResizeObserver|undefined,stopObserving:(()=>void)|undefined;
    const dispose=()=>{
      context.current=null;
      observer?.disconnect();
      stopObserving?.();
      state.current=null;
      map?.remove();
      map=undefined;
    };
    try{
      const engine=makeMap(host.current,{
        crs:CRS.EPSG4326,zoomControl:false,attributionControl:false,maxBounds:[[-91,-200],[91,200]],
        // The container observer handles both viewport and layout changes.
        // Leaflet's debounced window resize can fire after its pane is removed.
        trackResize:false,
        scrollWheelZoom:false,keyboard:false,boxZoom:false,minZoom:-2,maxZoom,
        zoomSnap:0.25,zoomDelta:0.5,inertia:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
      });
      map=engine;
      const features=new Map<string,LeafletPolygon>();
      geoJSON(countryGeometry,{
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
      const originPane=engine.createPane('atlasReportedOrigin');
      originPane.style.zIndex='415';originPane.style.pointerEvents='none';
      const originLinks=layerGroup().addTo(engine);
      const regionalLayers=layerGroup().addTo(engine);
      const labels=layerGroup().addTo(engine), addressLayers=layerGroup().addTo(engine);
      state.current={map:engine,features,points:addressLayers,labels,originLinks};
      const drawContext=()=>{
        labels.clearLayers();
        if(local.current.length&&engine.getZoom()>=8){
          const used:{x:number;y:number}[]=[];
          const marker=live.current.points[0];
          const markerPixel=marker?engine.latLngToContainerPoint([marker.latitude,marker.longitude]):null;
          for(const row of local.current){
            const part=row.polygons[0]?.[0]??[];
            const bounds=latLngBounds(part.map(([lon,lat]):[number,number]=>[lat,lon]));
            if(!bounds.isValid())continue;
            const position=bounds.getCenter(),pixel=engine.latLngToContainerPoint(position);
            if(pixel.x<30||pixel.x>engine.getSize().x-30||pixel.y<15||pixel.y>engine.getSize().y-15||
               (markerPixel&&Math.abs(markerPixel.x-pixel.x)<60&&Math.abs(markerPixel.y-pixel.y)<27)||
               used.some(p=>Math.abs(p.x-pixel.x)<65&&Math.abs(p.y-pixel.y)<18))continue;
            used.push(pixel);
            const text=document.createElement('span');
            text.textContent=row.label;text.setAttribute('aria-hidden','true');
            const label=tooltip({permanent:true,direction:'center',interactive:false,opacity:1,className:'atlas-local-label'})
              .setLatLng(position).setContent(text).addTo(labels);
            // These map labels are decorative; leave record tooltips accessible.
            label.getElement()?.setAttribute('aria-hidden','true');
          }
          return;
        }
        const size=engine.getSize();
        for(const item of visibleContextLabels(engine.getZoom(),size.x,size.y,(lat,lon)=>engine.latLngToContainerPoint([lat,lon]))){
          const node=document.createElement('span');
          node.textContent=item.name;
          node.setAttribute('aria-hidden','true');
          const label=tooltip({permanent:true,direction:'center',interactive:false,opacity:1,
            className:'atlas-context-label atlas-context-'+item.kind})
            .setLatLng([item.lat,item.lon]).setContent(node).addTo(labels);
          label.getElement()?.setAttribute('aria-hidden','true');
        }
      };
      const drawRegional=()=>{
        regionalLayers.clearLayers();
        if(local.current.length&&engine.getZoom()>=8){
          for(const shape of local.current){
            const refs=shape.polygons.map(poly=>poly.map(ring=>ring.map(([lon,lat]):[number,number]=>[lat,lon])));
            const geom=polygon(refs,{interactive:false,pane:'atlasRegional',className:'atlas-local-settlement',
              color:'#547e79',fillColor:'#b6d1c3',fillOpacity:.5,weight:1.3,dashArray:'5 3'}).addTo(regionalLayers);
            geom.getElement()?.setAttribute('aria-hidden','true');
          }
          return;
        }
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
      context.current={update:()=>{drawContext();drawRegional();}};
      const observe=()=>{
        const centre=engine.getCenter();
        setViewport({zoom:engine.getZoom(),lat:Math.round(centre.lat),lng:Math.round(centre.lng)});
        drawContext();
        drawRegional();
      };
      engine.on('moveend resize',observe);
      stopObserving=()=>{engine.off('moveend resize',observe);};
      engine.fitBounds(worldFrame,{padding:[10,10],animate:false});
      // The SVG is attached only after the initial viewport is set.
      for(const [key,shape] of features)shape.getElement()?.setAttribute('data-atlas-country',key);
      observe();
      observer=new ResizeObserver(()=>{
        if(state.current?.map!==engine)return;
        // Move the pane by the size delta to preserve the geographic center.
        engine.invalidateSize({animate:false,pan:true,debounceMoveend:false});
      });
      observer.observe(host.current);
    }catch{
      dispose();
      setMapAvailable(false);
    }
    return dispose;
  },[]);

  useEffect(()=>{
    const engine=state.current;
    if(!engine)return;
    for(const [key,feature] of engine.features){
      const enabled=countries.has(key);
      feature.getElement()?.classList.toggle('atlas-map-selectable',enabled);
      feature.setStyle({
        fillColor:enabled&&points.length===0?atlasCountryColor(key,color,countryValues):noFill,fillOpacity:enabled&&points.length===0?(country&&country!==key?0.47:0.9):1,
        color:enabled?(key===country?'#162f36':'#345760'):standardLine,weight:enabled?(key===country?3:1.4):0.8,
      });
    }
  },[countries,country,color,countryValues,points.length]);

  useEffect(()=>{
    const engine=state.current;if(!engine)return;
    engine.originLinks.clearLayers();
    if(!reportedOriginContext)return;
    for(const link of reportedOriginContext.links)for(const segment of link.segments){
      const path=polyline(segment.map(([lon,lat]):[number,number]=>[lat,lon]),{pane:'atlasReportedOrigin',interactive:false,color:'#9a4a2e',weight:2,dashArray:'5 4',opacity:.85}).addTo(engine.originLinks);
      path.getElement()?.setAttribute('data-reported-origin',link.origin);
      path.getElement()?.setAttribute('aria-hidden','true');
    }
    const [lon,lat]=reportedOriginContext.reportingAnchor;
    const jurisdiction=circleMarker([lat,lon],{pane:'atlasReportedOrigin',interactive:false,color:'#244349',fillColor:'#fff',fillOpacity:1,radius:6,weight:3}).addTo(engine.originLinks);
    jurisdiction.getElement()?.setAttribute('data-reporting-jurisdiction','US');
    jurisdiction.getElement()?.setAttribute('aria-hidden','true');
  },[reportedOriginContext]);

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
    const focus=points.find(p=>p.id===address);
    if(map&&focus){
      if(localPlaces.length)fitLocal(map,localPlaces,focus);
      else {
        const minimum=focus.minimumFocusZoom??pointContextZoom;
        map.setView([focus.latitude,focus.longitude],priorLocal.current?minimum:Math.max(minimum,map.getZoom()),{animate:false});
      }
    }
    priorLocal.current=localPlaces.length!==0;
  },[address,points,localPlaces]);

  const move=(x:number,y:number)=>state.current?.map.panBy([x,y],{animate:false});
  const zoom=(value:number)=>{const map=state.current?.map;if(map)map.setZoom(map.getZoom()+value,{animate:false});};
  const fit=()=>{
    const engine=state.current;
    if(!engine)return;
    if(reportedOriginContext){engine.map.fitBounds(worldFrame,{padding:[10,10],animate:false});return;}
    if(points.length===1){
      const p=points[0];
      if(localPlaces.length)fitLocal(engine.map,localPlaces,p);
      else engine.map.setView([p.latitude,p.longitude],p.minimumFocusZoom??pointContextZoom,{animate:false});
      return;
    }
    // Exact displayed point bounds, not multi-part country context, for a
    // multi-address cohort. France's generalized outline includes overseas.
    if(points.length>1){
      const locations=points.map((p):[number,number]=>[p.latitude,p.longitude]);
      engine.map.fitBounds(latLngBounds(locations),{padding:[24,24],maxZoom,animate:false});
      return;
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
    <div ref={host} className={'atlas-map'+(expanded?' atlas-map-expanded':'')+(localPlaces.length?' atlas-map-local':'')} role="region"
      aria-labelledby={labelledBy} aria-describedby={describedBy}
      tabIndex={mapAvailable?0:-1} onKeyDown={keydown}
      onFocus={()=>{if(workspace)state.current?.map.scrollWheelZoom.enable();}}
      onBlur={()=>state.current?.map.scrollWheelZoom.disable()} data-atlas-zoom={viewport.zoom} data-atlas-center={`${viewport.lat},${viewport.lng}`}/>
    {mapAvailable?<div className="atlas-map-actions" aria-label="Map viewport controls">
      <button type="button" aria-label="Zoom in" onClick={()=>zoom(0.5)} disabled={viewport.zoom>=maxZoom}>+</button>
      <button type="button" aria-label="Zoom out" onClick={()=>zoom(-0.5)} disabled={viewport.zoom<=-2}>−</button>
      <button type="button" onClick={fit} disabled={!hasMappedRows}>Fit to cohort</button>
      <button type="button" onClick={reset}>Reset map</button>
      {regional&&localPlaces.length===0&&<button type="button" onClick={zoomForDetail}>Zoom to see regional detail</button>}
    </div>:<p role="status">Map unavailable. The country controls and evidence table remain usable.</p>}
  </div>;
}
