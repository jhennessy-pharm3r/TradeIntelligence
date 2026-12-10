import {useEffect,useRef,useState} from 'react';
import {Map as GLMap,Popup,LngLatBounds,addProtocol,type GeoJSONSource,type MapMouseEvent} from 'maplibre-gl';
import {Protocol} from 'pmtiles';
import type {FeatureCollection,Point,Polygon,MultiPolygon,LineString} from 'geojson';
import {atlasCountryColor,type AtlasMapProps} from './AtlasMap';
import {getWorldGeometry} from './natural-earth-geometry';
import {allowedBasemapRequest,ownerBasemap,OPENFREEMAP_STYLE} from './basemap-policy';
import 'maplibre-gl/dist/maplibre-gl.css';
const countriesId='pharm3r-countries',pointsId='pharm3r-addresses';
const fills='pharm3r-country-fill',lines='pharm3r-country-line',clusters='pharm3r-address-clusters',markers='pharm3r-address-points';
const originLinksId='pharm3r-reported-origin-links',originReportId='pharm3r-reporting-jurisdiction';
const worldCenter:[number,number]=[0,20];
const worldZoom=0.65;
function worldView(map:GLMap,duration=0){
  map.fitBounds([[-179,-72],[179,83]],{padding:12,maxZoom:1.1,duration});
}
let pmtilesRegistered=false;
function countryData(p:AtlasMapProps):FeatureCollection<Polygon|MultiPolygon>{
  if(p.points.length)return {type:'FeatureCollection',features:[]};
  return {type:'FeatureCollection',features:(p.countryGeometry??getWorldGeometry()).features.filter(f=>f.properties.country&&p.countries.has(f.properties.country))
    .map(f=>({...f,properties:{country:f.properties.country,selected:f.properties.country===p.country,quantitative:!!p.countryValues,color:atlasCountryColor(f.properties.country!,p.color,p.countryValues)}}))};
}
function pointData(p:AtlasMapProps):FeatureCollection<Point>{
  return {type:'FeatureCollection',features:p.points.map(a=>({type:'Feature',geometry:{type:'Point',coordinates:[a.longitude,a.latitude]},
    properties:{id:a.id,label:a.label,publisher:a.publisher,selected:a.id===p.address}}))};
}
function originLines(p:AtlasMapProps):FeatureCollection<LineString>{return {type:'FeatureCollection',features:(p.reportedOriginContext?.links??[]).flatMap(link=>link.segments.map(coordinates=>({type:'Feature' as const,geometry:{type:'LineString' as const,coordinates},properties:{origin:link.origin}})))}}
function originReport(p:AtlasMapProps):FeatureCollection<Point>{return {type:'FeatureCollection',features:p.reportedOriginContext?[{type:'Feature',geometry:{type:'Point',coordinates:p.reportedOriginContext.reportingAnchor},properties:{jurisdiction:'US'}}]:[]}}
function fit(map:GLMap,p:AtlasMapProps){
  if(p.reportedOriginContext){worldView(map,350);return;}
  if(p.points.length===1){const a=p.points[0];map.easeTo({center:[a.longitude,a.latitude],zoom:12,duration:450});return;}
  const b=new LngLatBounds();
  if(p.points.length>1){for(const a of p.points)b.extend([a.longitude,a.latitude]);}
  else for(const f of (p.countryGeometry??getWorldGeometry()).features){
    const c=f.properties.country;
    if(!c||!(p.country?c===p.country:p.countries.has(c)))continue;
    const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
    for(const poly of polys)for(const ring of poly)for(const v of ring)b.extend([v[0],Math.max(-85,Math.min(85,v[1]))]);
  }
  if(!b.isEmpty())map.fitBounds(b,{padding:35,maxZoom:p.points.length?13:6,duration:450});
}
function focus(map:GLMap,p:AtlasMapProps){
  const a=p.points.find(x=>x.id===p.address);
  if(a)map.easeTo({center:[a.longitude,a.latitude],zoom:Math.max(14,map.getZoom()),duration:400});
  else if(p.country||p.points.length)fit(map,p);else worldView(map,350);
}
const reason='Detailed basemap unavailable; showing bundled offline geography.';
// Bounded diagnostic reasons distinguish unsupported WebGL, provider errors and readiness failures without exporting URLs or investigation context.
type MapFailure='provider-or-renderer'|'context-lost'|'initial-timeout'|'vector-style'|'source-readiness'|'initialization'|'offline'|'overlay';
export function OnlineAtlasMap({props,onFailure}:{props:AtlasMapProps;onFailure:(message:string)=>void}){
  const host=useRef<HTMLDivElement>(null),container=useRef<HTMLDivElement>(null),mapRef=useRef<GLMap|null>(null);
  const latest=useRef(props),failure=useRef(onFailure);
  latest.current=props;failure.current=onFailure;
  const [ready,setReady]=useState(false),[zoom,setZoom]=useState(worldZoom),[owner,setOwner]=useState(false),[full,setFull]=useState(false),[tilesReady,setTilesReady]=useState(false);
  const [visibleVectorFeatures,setVisibleVectorFeatures]=useState(0);
  // Diagnose actual rendered reporting overlays, not expected source counts.
  const [renderedOrigins,setRenderedOrigins]=useState(''),[renderedReportingJurisdiction,setRenderedReportingJurisdiction]=useState('');
  useEffect(()=>{
    if(!host.current)return;
    let map:GLMap|undefined,observer:ResizeObserver|undefined,stopped=false,failed=false;
    let timeout:ReturnType<typeof setTimeout>|undefined,popup:Popup|undefined;
    const fail=(kind:MapFailure)=>{if(!stopped&&!failed){failed=true;failure.current(reason+' ('+kind+')');}};
    const offline=()=>fail('offline');
    const contextLost=()=>fail('context-lost');
    const fullscreen=()=>setFull(document.fullscreenElement===container.current);
    document.addEventListener('fullscreenchange',fullscreen);
    window.addEventListener('offline',offline);
    try{
      const cfg=ownerBasemap(document.baseURI,import.meta.env.VITE_ATLAS_PMTILES_STYLE,import.meta.env.VITE_ATLAS_PMTILES_ARCHIVE);
      setOwner(!!cfg);
      if(cfg&&!pmtilesRegistered){addProtocol('pmtiles',new Protocol({metadata:true}).tile);pmtilesRegistered=true;}
      map=new GLMap({
        container:host.current,style:cfg?.style??OPENFREEMAP_STYLE,center:worldCenter,zoom:worldZoom,minZoom:-1.5,maxZoom:19,
        attributionControl:false,renderWorldCopies:false,dragRotate:false,pitchWithRotate:false,scrollZoom:false,keyboard:true,
        transformRequest:(url)=>({url:allowedBasemapRequest(url,cfg),credentials:'same-origin',referrerPolicy:'no-referrer'}),
      });
      const m=map;mapRef.current=m;
      m.touchZoomRotate.disableRotation();
      // A failed individual glyph or tile must not destroy an otherwise usable map.
      m.on('error',()=>{if(!m.getStyle()?.layers?.length)fail('provider-or-renderer');});
      m.getCanvas().addEventListener('webglcontextlost',contextLost);
      timeout=setTimeout(()=>fail('initial-timeout'),24000);
      observer=new ResizeObserver(()=>m.resize());observer.observe(host.current);
      m.on('moveend',()=>setZoom(m.getZoom()));
      m.on('movestart',()=>setTilesReady(false));
      m.on('sourcedataloading',()=>setTilesReady(false));
      popup=new Popup({closeButton:false,closeOnClick:false,offset:12,maxWidth:'270px'});
      const tip=popup;
      m.once('load',()=>{
        if(stopped||failed)return;
        try{
          const style=m.getStyle();
          const vectorIds=Object.entries(style.sources).filter(([,s])=>s.type==='vector').map(([id])=>id);
          if(!vectorIds.length||!style.layers.some(l=>'source' in l&&vectorIds.includes(String(l.source)))){fail('vector-style');return;}
          m.addSource(countriesId,{type:'geojson',data:countryData(latest.current)});
          m.addLayer({id:fills,type:'fill',source:countriesId,paint:{'fill-color':['get','color'],
            'fill-opacity':['interpolate',['linear'],['zoom'],0,['case',['boolean',['get','quantitative'],false],0.72,['case',['boolean',['get','selected'],false],0.25,0.13]],4,['case',['boolean',['get','quantitative'],false],0.35,0.12],7,0]}});
          m.addLayer({id:lines,type:'line',source:countriesId,paint:{'line-color':'#286260',
            'line-width':['case',['boolean',['get','selected'],false],2,1],
            'line-opacity':['interpolate',['linear'],['zoom'],0,0.85,4,0.65,7,0]}});
          m.addSource(originLinksId,{type:'geojson',data:originLines(latest.current)});
          m.addLayer({id:'pharm3r-origin-context-lines',type:'line',source:originLinksId,paint:{'line-color':'#9a4a2e','line-width':2,'line-dasharray':[2,2],'line-opacity':.85}});
          m.addSource(originReportId,{type:'geojson',data:originReport(latest.current)});
          m.addLayer({id:'pharm3r-reporting-context-marker',type:'circle',source:originReportId,paint:{'circle-color':'#ffffff','circle-radius':6,'circle-stroke-color':'#244349','circle-stroke-width':3}});
          m.addSource(pointsId,{type:'geojson',data:pointData(latest.current),cluster:true,clusterRadius:36,clusterMaxZoom:12});
          m.addLayer({id:clusters,type:'circle',source:pointsId,filter:['has','point_count'],
            paint:{'circle-color':'#286260','circle-radius':['step',['get','point_count'],15,10,20,30,25],
              'circle-stroke-color':'#ffffff','circle-stroke-width':2}});
          // Reuse the provider's declared literal font stack rather than guessing glyph availability.
          const font=style.layers.find(l=>l.type==='symbol'&&Array.isArray(l.layout?.['text-font'])&&
            l.layout?.['text-font'].every(x=>typeof x==='string'));
          if(style.glyphs&&font?.type==='symbol')m.addLayer({id:'pharm3r-cluster-count',type:'symbol',source:pointsId,filter:['has','point_count'],
            layout:{'text-field':['to-string',['get','point_count']],'text-size':12,'text-font':font.layout?.['text-font']},
            paint:{'text-color':'#ffffff'}});
          m.addLayer({id:markers,type:'circle',source:pointsId,filter:['!', ['has','point_count']],
            paint:{'circle-color':'#b96048','circle-radius':['case',['boolean',['get','selected'],false],10,7],
              'circle-stroke-width':2,'circle-stroke-color':'#ffffff'}});
          const pointHit=(e:MapMouseEvent)=>m.queryRenderedFeatures(e.point,{layers:[markers,clusters]})[0];
          m.on('mousemove',e=>{
            const f=pointHit(e),c=m.queryRenderedFeatures(e.point,{layers:[fills]})[0];
            m.getCanvas().style.cursor=f||c?'pointer':'grab';
            if(!f){tip.remove();return;}
            const content=document.createElement('div'),title=document.createElement('strong'),detail=document.createElement('div');
            if(f.properties.point_count){title.textContent=String(f.properties.point_count)+' mapped address observations';detail.textContent='Select to zoom into this cluster.';}
            else{title.textContent=String(f.properties.label);detail.textContent='Mapped business address only · '+String(f.properties.publisher);}
            content.append(title,detail);tip.setLngLat(e.lngLat).setDOMContent(content).addTo(m);
          });
          m.getCanvas().addEventListener('mouseleave',()=>tip.remove());
          m.on('click',e=>{
            const f=pointHit(e);
            if(f?.properties.point_count&&f.geometry.type==='Point'){
              const center=f.geometry.coordinates as [number,number];
              void (m.getSource(pointsId) as GeoJSONSource).getClusterExpansionZoom(Number(f.properties.cluster_id))
                .then(z=>{if(!stopped)m.easeTo({center,zoom:z,duration:400});}).catch(()=>fail('overlay'));return;
            }
            const id=f?.properties.id;
            if(typeof id==='string'&&latest.current.points.some(p=>p.id===id)){latest.current.onAddressSelect(id);return;}
            const c=m.queryRenderedFeatures(e.point,{layers:[fills]})[0]?.properties.country;
            if(typeof c==='string'&&latest.current.countries.has(c))latest.current.onSelect(c);
          });
          if(latest.current.country||latest.current.address)focus(m,latest.current);else if(latest.current.points.length)fit(m,latest.current);else worldView(m);
          const checkReady=()=>{
            if(stopped||failed)return;
            // Wait for all visible tiles rather than treating a transient empty idle event as a fatal error.
            const visible=m.queryRenderedFeatures().filter(f=>vectorIds.includes(f.source)).length;
            if(!visible)return;
            m.off('idle',checkReady);clearTimeout(timeout);setVisibleVectorFeatures(visible);setReady(true);setZoom(m.getZoom());
          };
          m.on('idle',checkReady);
          m.on('idle',()=>{
            if(stopped||failed)return;
            const settled=m.areTilesLoaded()&&vectorIds.some(id=>m.isSourceLoaded(id));
            setTilesReady(settled);
            if(settled){
               const rendered=m.queryRenderedFeatures();
               setVisibleVectorFeatures(rendered.filter(f=>vectorIds.includes(f.source)).length);
               const origins=latest.current.reportedOriginContext?[...new Set(rendered.filter(f=>f.layer.id==='pharm3r-origin-context-lines')
                 .map(f=>String(f.properties.origin)))].sort().join(','):'';
               setRenderedOrigins(origins);
               setRenderedReportingJurisdiction(latest.current.reportedOriginContext&&rendered.some(f=>
                 f.layer.id==='pharm3r-reporting-context-marker'&&f.properties.jurisdiction==='US')?'US':'');
             }
          });
        }catch{fail('overlay');}
      });
    }catch{fail('initialization');}
    return ()=>{stopped=true;clearTimeout(timeout);document.removeEventListener('fullscreenchange',fullscreen);window.removeEventListener('offline',offline);
      observer?.disconnect();popup?.remove();map?.remove();mapRef.current=null;};
  },[]);
  useEffect(()=>{
    const m=mapRef.current;if(!m||!ready)return;
    try{
      void Promise.resolve((m.getSource(countriesId) as GeoJSONSource).setData(countryData(props))).catch(()=>failure.current(reason));
      void Promise.resolve((m.getSource(originLinksId) as GeoJSONSource).setData(originLines(props))).catch(()=>failure.current(reason));
      void Promise.resolve((m.getSource(originReportId) as GeoJSONSource).setData(originReport(props))).catch(()=>failure.current(reason));
      void Promise.resolve((m.getSource(pointsId) as GeoJSONSource).setData(pointData(props))).catch(()=>failure.current(reason));
    }catch{failure.current(reason);}
  },[props.countries,props.country,props.color,props.countryValues,props.points,props.address,props.reportedOriginContext,ready]);
  useEffect(()=>{const m=mapRef.current;if(m&&ready)focus(m,latest.current);},[props.country,props.address,ready]);
  const reset=()=>{if(mapRef.current)worldView(mapRef.current,350);};
  const toggleFull=()=>{if(document.fullscreenElement===container.current){void document.exitFullscreen?.().catch(()=>{});}
    else if(container.current?.requestFullscreen)void container.current.requestFullscreen().catch(()=>{});};
  return <div className="atlas-canvas atlas-vector-canvas" ref={container}>
    <div className="atlas-vector-top"><span className="atlas-vector-status" aria-live="polite">{ready?'Detailed vector basemap':'Loading detailed vector basemap…'}</span>
      <span>{owner?'Owner-hosted PMTiles':'OpenFreeMap · OpenStreetMap'}</span></div>
    <div ref={host} className={'atlas-map atlas-map-vector'+(props.expanded?' atlas-map-expanded':'')} role="region"
      aria-labelledby={props.labelledBy} aria-describedby={props.describedBy}
      data-atlas-renderer="maplibre" data-atlas-ready={ready?'true':'false'} data-atlas-tiles-ready={tilesReady?'true':'false'}
      data-atlas-visible-vector-features={visibleVectorFeatures} data-atlas-zoom={zoom.toFixed(2)}
       data-atlas-rendered-reporting-origins={renderedOrigins} data-atlas-rendered-reporting-jurisdiction={renderedReportingJurisdiction}
      onFocus={()=>{if(props.workspace)mapRef.current?.scrollZoom.enable();}}
      onBlur={()=>mapRef.current?.scrollZoom.disable()}/>
    <div className="atlas-map-actions" aria-label="Map viewport controls">
      <button type="button" aria-label="Zoom in" disabled={!ready||zoom>=19} onClick={()=>mapRef.current?.zoomIn()}>+</button>
      <button type="button" aria-label="Zoom out" disabled={!ready||zoom<=-1.5} onClick={()=>mapRef.current?.zoomOut()}>−</button>
      <button type="button" disabled={!ready||!props.countries.size} onClick={()=>{if(mapRef.current)fit(mapRef.current,latest.current);}}>Fit to cohort</button>
      <button type="button" disabled={!ready} onClick={reset}>Reset map</button>
      {document.fullscreenEnabled&&<button type="button" onClick={toggleFull}>{full?'Exit full screen':'Full screen map'}</button>}
    </div>
    <p className="atlas-attribution">{owner?'Owner-hosted vector tiles · ':<><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · © <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> · </>}
      Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. Evidence overlays use separately sourced public data.</p>
  </div>;
}
