import {useId,useLayoutEffect,useMemo,useRef,useState,useSyncExternalStore,type MouseEvent,type ReactNode} from 'react';
import type {Release,Route} from '../model';
import {AtlasRenderer} from './AtlasRenderer';
import {eligibleLocalContext,localContext,type PlaceContext} from './local-place-context';
import {AtlasLayerGuide} from './AtlasLayerGuide';
import {atlasPages,geographyName,selectAtlasCohort,type AtlasLayerId,type AtlasRow} from './geographic-atlas-model';
import {atlasEvidenceHref,atlasFrenchSourceUrl,atlasWorkspacePermalink,canReviewAtlasFilingContext,openAtlasFrenchSource,takeAtlasFrenchSourceReturn,trackAtlasFrenchOrigin,readAtlasFilingContext,readAtlasLocation,readAtlasRegional,readAtlasWorkspace,readLocalAtlasContext,writeAtlasFilingContext,writeAtlasLocation,writeAtlasRegional,writeAtlasWorkspace,writeLocalAtlasContext,type AtlasLocation} from './atlas-location';
import {frenchAuthorityCatalogue,frenchAuthorityTerms} from './fr-ban-address-atlas';
import leafletNotice from './leaflet-notice.txt?raw';
import './geographic-atlas.css';

declare const __RELEASE_CONTENT_SHA256__: string;
const noLocalContext:PlaceContext[]=[];
const noColor='#91a3a3';
const noEvidenceCountries=new Set<string>();
const exactRows=(rows:AtlasRow[],item:string,plural:string)=>rows.length+' '+(rows.length===1?item:plural);
function scopedLabel(id:AtlasLayerId,rows:AtlasRow[]){
  if(id==='filed-address'){
    const filed=rows.filter(row=>row.country!==null),unassigned=rows.filter(row=>row.country===null);
    return [filed.length?exactRows(filed,'filed address row','filed address rows'):'',
      unassigned.length?exactRows(unassigned,'unassigned candidate FEI','unassigned candidate FEIs'):''].filter(Boolean).join(' · ');
  }
  if(id==='mapped-business-address')return exactRows(rows,'mapped business address','mapped business addresses');
  if(id==='market-register')return exactRows(rows,'register source group','register source groups');
  if(id==='reported-market-role')return exactRows(rows,'regulatory notice','regulatory notices');
  if(id==='refusal-jurisdiction')return exactRows(rows,'FDA refusal line','FDA refusal lines');
  return '';
}

const paints:Record<AtlasLayerId,string>={
  'filed-address':'#70a6a3','mapped-business-address':'#bd674c','market-register':'#6385a9','reported-market-role':'#a58ab1','refusal-jurisdiction':'#ce8c70',
  'operating-site':noColor,'manufacturing-site':noColor,'research-site':noColor,'logistics-site':noColor,
  'external-partner':noColor,'company-trade':noColor,'company-export':noColor,'upstream-reported':noColor,'hazard':noColor,
};
const matches=(row:AtlasRow,query:string)=>!query||[row.label,row.country??'',geographyName(row.country),row.id,row.publisher,...(row.searchAliases??[])].some(x=>x.toLowerCase().includes(query));

function subscribeHash(change:()=>void){
  window.addEventListener('hashchange',change);
  window.addEventListener('popstate',change);
  return ()=>{window.removeEventListener('hashchange',change);window.removeEventListener('popstate',change);};
}
const getHash=()=>window.location.hash;
const civicVisitKey='tradeAtlasCivicAddressVisit';
type CivicVisit={id:string;filed:string;mapped:string};
const activatePublicFrenchSource=(e:MouseEvent<HTMLAnchorElement>)=>{
  if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(openAtlasFrenchSource(e.currentTarget.href))e.preventDefault();
};

type Props={release:Release;route:Route;country:string;onCountryChange:(country:string)=>void;scopeEvidenceHref?:(href:string)=>string;workspaceScope?:ReactNode};
export function GeographicAtlas({release,route,country,onCountryChange,scopeEvidenceHref,workspaceScope}:Props){
  const id=useId();
  const field=useRef<HTMLInputElement>(null);
  const publicField=useRef<HTMLInputElement>(null);
  const hash=useSyncExternalStore(subscribeHash,getHash,()=> '');
  const [expanded,setExpanded]=useState(false);
  const [panelOpen,setPanelOpen]=useState(true);
  const [draft,setDraft]=useState<{hash:string;value:string}>();
  const {layer:activeLayer,search}=readAtlasLocation(hash,route.page);
  const canReviewOrigin=route.page==='trade'&&activeLayer==='refusal-jurisdiction'&&canReviewAtlasFilingContext(hash);
  const reviewOrigin=canReviewOrigin&&readAtlasFilingContext(hash);
  const {workspace,address}=readAtlasWorkspace(hash);
  const preview=route.page==='overview'&&!workspace;
  const previewHistoryKey='stagoOverviewAtlasRecords';
  const [previewDetailsOpen,setPreviewDetailsOpen]=useState(()=>!!history.state?.[previewHistoryKey]||!!country||!!search||!!address||activeLayer!=='filed-address');
  const rememberPreview=(open:boolean)=>{
    setPreviewDetailsOpen(open);
    if(preview){try{history.replaceState({...history.state,[previewHistoryKey]:open},'');}catch{/* local view remains usable */}}
  };
  useLayoutEffect(()=>{if(preview&&(country||search||address||activeLayer!=='filed-address'))setPreviewDetailsOpen(true);},[preview,country,search,address,activeLayer]);
  const regional=readAtlasRegional(hash);
  const focusedRow=useRef<HTMLTableRowElement>(null);
  const registerHeading=useRef<HTMLHeadingElement>(null);
  const selectedLocateButton=useRef<HTMLButtonElement>(null);
  const setRegional=(enabled:boolean)=>{
    const current=getHash();
    const target=writeAtlasRegional(current,enabled);
    if(current!==target)window.location.hash=target;
  };
  const searchInput=draft?.hash===hash?draft.value:search;
  const applyAtlas=(updater:Partial<AtlasLocation>)=>{
    const current=getHash();
    const target=writeAtlasLocation(current,route.page,updater);
    if(target!==current)window.location.hash=target;
  };
  const layers=useMemo(()=>selectAtlasCohort(release,route,country,__RELEASE_CONTENT_SHA256__),[release,route,country]);
  const layer=layers.find(l=>l.id===activeLayer);
  const query=search.trim().toLowerCase();
  const displayed=useMemo(()=>layer?.inCountry.filter(row=>matches(row,query))??[],[layer,query]);
  const civicById=useMemo(()=>{
    const exact=new Map<string,AtlasRow|null>();
    if(!workspace||activeLayer!=='filed-address')return exact;
    for(const row of layers.find(item=>item.id==='mapped-business-address')?.inCountry??[])
      exact.set(row.id,exact.has(row.id)?null:row);
    return exact;
  },[workspace,activeLayer,layers]);
  // Opening the evidence table or drafting a search does not change country options.
  const {keys,mapped}=useMemo(()=>{
    const searched=layer?.rows.filter(row=>matches(row,query))??[];
    const keys=[...new Set(searched.flatMap(row=>row.country?[row.country]:[]))].sort((a,b)=>geographyName(a).localeCompare(geographyName(b)));
    return {keys,mapped:new Set(keys)};
  },[layer,query]);
  const points=useMemo(()=>displayed.flatMap(row=>row.point?[row.point]:[]),[displayed]);
  const selectedPoint=points.find(point=>point.id===address);
  const civicOpeners=useRef(new Map<string,HTMLAnchorElement>());
  const lastCivicHash=useRef<string|undefined>(undefined);
  useLayoutEffect(()=>{
    const previous=lastCivicHash.current;
    lastCivicHash.current=hash;
    const visit=history.state?.[civicVisitKey] as CivicVisit|undefined;
    if(!workspace||!visit||previous===hash)return;
    // Restore only a transition between the two exact tagged entries, not
    // a direct permalink or a return from an independent source drill.
    if(hash===visit.mapped&&previous===visit.filed&&selectedPoint?.id===visit.id)selectedLocateButton.current?.focus();
    if(hash===visit.filed&&previous===visit.mapped){
      const opener=civicOpeners.current.get(visit.id);
      if(opener?.hash===visit.mapped&&opener.getClientRects().length)opener.focus();
    }
  },[hash,workspace,selectedPoint?.id]);
  const openCivicMatch=(event:MouseEvent<HTMLAnchorElement>,id:string)=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    if(getHash()!==hash){event.preventDefault();return;}
    const before=location.href,after=event.currentTarget.href;
    const visit:CivicVisit={id,filed:hash,mapped:event.currentTarget.hash};
    try{
      history.replaceState({...history.state,[civicVisitKey]:visit},'');
      history.pushState({[civicVisitKey]:visit},'',after);
    }catch{return;}
    event.preventDefault();
    window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL:before,newURL:after}));
  };
  const franceOpeners=useRef(new Map<string,HTMLAnchorElement>());
  useLayoutEffect(()=>{
    const track=trackAtlasFrenchOrigin();
    const raf=requestAnimationFrame(()=>{
      const ticket=takeAtlasFrenchSourceReturn();
      const opener=ticket?franceOpeners.current.get(ticket.id):undefined;
      if(ticket&&opener?.hash===ticket.target&&opener.getClientRects().length)opener.focus();
    });
    return ()=>{track?.();cancelAnimationFrame(raf);};
  },[hash]);
  const showFrenchContext=!!(activeLayer==='mapped-business-address'&&
    (country==='FR'||displayed.some(r=>r.id===selectedPoint?.id&&r.country==='FR'))&&
    displayed.some(r=>r.country==='FR'&&r.point));
  const canShowLocal=!!eligibleLocalContext(localContext.id,workspace,selectedPoint?.id??'',country);
  const activeLocal=eligibleLocalContext(readLocalAtlasContext(hash),workspace,selectedPoint?.id??'',country);
  const toggleLocal=()=>{
    const current=getHash(), target=writeLocalAtlasContext(current,activeLocal?'':localContext.id);
    if(current!==target)window.location.hash=target;
  };
  const publicPermalink=workspace?atlasWorkspacePermalink(window.location.href,selectedPoint?.id??''):'';
  if(!atlasPages.some(page=>page===route.page)||route.record||!layer)return null;
  const apply=(value:string)=>{if(preview)rememberPreview(true);onCountryChange(country===value?'':value);};

  const selectPoint=(next:string)=>{
    setPanelOpen(true);if(preview)rememberPreview(true);
    const current=getHash();
    const target=writeAtlasWorkspace(current,{address:next});
    if(current!==target)window.location.hash=target;
  };
  const clearSelectedPoint=(event:MouseEvent<HTMLButtonElement>)=>{
    // The keyboard/assistive click removes its own control; pointer clicks
    // should not scroll the user to the evidence row.
    if(event.detail===0)selectedLocateButton.current?.focus();
    selectPoint('');
  };
  const atlasSearch=<form className="atlas-search" onSubmit={e=>{e.preventDefault();applyAtlas({search:searchInput});setDraft(undefined);}}>
          <label>Search atlas evidence <input ref={field} value={searchInput} maxLength={160} onChange={e=>setDraft({hash,value:e.currentTarget.value})} placeholder="Country, record or source" type="search"/></label>
          <button type="submit">Search atlas</button>
          {(searchInput||search)&&<button type="button" onClick={()=>{applyAtlas({search:''});setDraft(undefined);field.current?.focus();}}>Clear atlas search</button>}
        </form>;
  const frenchContext=showFrenchContext?<p className="atlas-help" id={id+'map-place'}>Hauts-de-Seine, France · civic address points, not operating sites.</p>:null;
  const layerControls=<div className={'atlas-controls'+(workspace?' atlas-workspace-layer':'')}>
        <label><span id={id+'layer-label'}>Evidence layer</span> <select aria-labelledby={id+'layer-label'} value={activeLayer} onChange={e=>{if(preview)rememberPreview(true);applyAtlas({layer:e.currentTarget.value as AtlasLayerId});}}>
          {layers.map(l=><option key={l.id} value={l.id}>{l.label}{l.state==='not-assessed'?' · not assessed':''}</option>)}
        </select></label>
        {canReviewOrigin&&<button type="button" aria-pressed={reviewOrigin} onClick={()=>{
          const current=getHash(),next=writeAtlasFilingContext(current,!reviewOrigin);
          if(current!==next)window.location.hash=next;
        }}>Review reported origin</button>}
        {!workspace&&!preview&&atlasSearch}
      </div>;
  const mapHelp=<p className="atlas-help" id={id+'map-help'}>Pan by dragging or using arrow keys; + and − zoom. {workspace&&'When the map is focused, you can also use the wheel. '}Country buttons and the table work without the map. {reviewOrigin&&'This is reported filing context, not a route or shipment.'}</p>;
  const registerTitle=reviewOrigin?'Reported origin → U.S. FDA filing jurisdiction':
    !workspace?'Evidence by country':layer.id==='filed-address'||layer.id==='mapped-business-address'?'Location register':'Evidence register';
  const resultText=layer.state==='not-assessed'?'Not assessed. No eligible geographic rows to map.':
    layer.state==='outside-filter'?'This layer does not apply to the current evidence filters.':
    !displayed.length?'No matching rows in this reviewed layer. Not evidence of absence.':
    reviewOrigin?'No eligible origin connections. Review the exact filings below.':
    `${scopedLabel(layer.id,displayed)} · ${country?geographyName(country):'all applicable countries'}`;
  return <section className={'geographic-atlas'+(workspace?' geographic-atlas-workspace':'')+(preview?' geographic-atlas-overview-preview':'')} aria-labelledby={id+'heading'}>
    <div className={workspace?'atlas-heading atlas-workspace-toolbar':'atlas-heading'}>
      {workspace?<h2 className="atlas-sr-only" id={id+'heading'}>Global evidence atlas</h2>:<div>
        <p className="atlas-kicker">GEOGRAPHIC INTELLIGENCE</p>
        <h2 id={id+'heading'}>Global evidence atlas</h2>
        <p>Compare what the sources document. A shaded country is not a site, shipment or sales market.</p>
      </div>}
      <div className="atlas-view-actions">
        <a className="atlas-view-link" href={writeAtlasWorkspace(hash,{workspace:!workspace})} aria-label={workspace?'Return to dashboard':undefined}>
          {workspace?<><span className="atlas-wide-label">Return to dashboard</span><span className="atlas-compact-label">Dashboard</span></>:'Open full map workspace'}
        </a>
        {workspace?<><button type="button" aria-expanded={panelOpen} aria-controls={id+'atlas-side'}
          aria-label={panelOpen?'Hide evidence table':'Show evidence table'} onClick={()=>setPanelOpen(!panelOpen)}>
          <span className="atlas-wide-label">{panelOpen?'Hide evidence table':'Show evidence table'}</span>
          <span className="atlas-compact-label">{panelOpen?'Hide table':'Show table'}</span>
        </button>
          <button className="atlas-register-jump" type="button" aria-controls={id+'atlas-side'} disabled={!panelOpen}
            onClick={()=>registerHeading.current?.focus()}>Jump to records</button></>:<button type="button" aria-expanded={expanded} aria-controls={id+'atlas-body'} onClick={()=>setExpanded(!expanded)}>
          {expanded?'Compact view':'Expand map'}
        </button>}
      </div>
      {workspace&&layerControls}
      {workspace&&workspaceScope}
    </div>
    <div id={id+'atlas-body'} className={'atlas-body'+(expanded?' atlas-expanded':'')+(workspace&&!panelOpen?' atlas-panel-closed':'')}>
      {!workspace&&layerControls}
      <div className="atlas-main">
        <div className={workspace?'atlas-workspace-map':undefined}>
          <h3 className={workspace?'atlas-sr-only':'atlas-kicker'} id={id+'map-assisted'}>{reviewOrigin?'Reported origin → U.S. FDA filing jurisdiction':layer.label} · map</h3>
          {!workspace&&frenchContext}
          {reviewOrigin&&<p className="atlas-help" id={id+'origin-limit'}>No eligible reported origins to draw. Review the exact FDA records in the evidence table.</p>}
          <AtlasRenderer countries={reviewOrigin?noEvidenceCountries:mapped} country={reviewOrigin?'':country} color={paints[layer.id]} expanded={expanded||workspace} workspace={workspace} regional={regional&&workspace} localPlaces={activeLocal?.properties??noLocalContext} points={points} address={selectedPoint?.id??''} onAddressSelect={selectPoint}
            mapFirst={workspace||preview} labelledBy={id+'map-assisted'} describedBy={id+'map-help'+(reviewOrigin?' '+id+'origin-limit':'')+(showFrenchContext?' '+id+'map-place':'')} onSelect={apply}/>
          {workspace&&!panelOpen&&<div className="atlas-controls atlas-workspace-search">{atlasSearch}</div>}
          {workspace&&frenchContext}
          {canShowLocal&&<div className="atlas-local-control">
            <button type="button" aria-pressed={!!activeLocal} onClick={toggleLocal}>Lemgo area context</button>
            {activeLocal&&<div>
              <p>{activeLocal.properties.length} selected settlement outlines · {activeLocal.source} · captured {activeLocal.fetched}. Neutral basemap detail, not municipal boundaries, buildings or company evidence.</p>
              <details><summary>Place names in this view</summary><p>{activeLocal.properties.map(row=>row.label).join(' · ')}</p></details>
            </div>}
          </div>}
          <div className="atlas-legend">
            {!reviewOrigin&&layer.rule.geometry!=='none'&&<span><i className={layer.rule.geometry==='administrative-point'?'atlas-legend-point':undefined} style={{background:paints[layer.id]}}/> {layer.rule.geometry==='administrative-point'?'Mapped address point only':layer.label}</span>}
            {activeLocal&&<span className="atlas-map-settlement-key"><i/> Generalized settlement outline; not a company location</span>}
            {workspace&&regional&&!activeLocal&&<>
              <span className="atlas-map-reference-key"><i/> Regional boundary context</span>
              <span className="atlas-map-water-key"><i/> River or lake context</span>
            </>}
            <span><i className="atlas-legend-neutral"/> {reviewOrigin?'Basemap only: no eligible origin connections':'No qualifying evidence in this view, not absence'}</span>
          </div>
          {selectedPoint&&panelOpen&&(!preview||previewDetailsOpen)&&<button type="button" className="atlas-selected-row-jump" onClick={()=>focusedRow.current?.focus()}>Go to selected evidence row</button>}
          {!workspace&&mapHelp}
        </div>
        {preview&&<div className="atlas-preview-disclosure"><div role="status" className="atlas-results">{resultText}</div><button type="button" aria-expanded={previewDetailsOpen} aria-controls={id+'atlas-side'} onClick={()=>rememberPreview(!previewDetailsOpen)}>{previewDetailsOpen?'Hide map records':'Show map records'}</button></div>}
        <div className={'atlas-side'+(workspace?' atlas-workspace-register':'')} id={id+'atlas-side'} hidden={(workspace&&!panelOpen)||(preview&&!previewDetailsOpen)}
          role={workspace?'region':undefined} aria-labelledby={workspace?id+'register-title':undefined}>
          <h3 id={id+'register-title'} ref={registerHeading} tabIndex={workspace?-1:undefined}>{registerTitle}</h3>
          <p className="atlas-scope">{reviewOrigin
            ?'No reviewed original refusal line here supplies a reported origin for mapping. The U.S. FDA is the filing authority, not a destination. A reported manufacturer address is not origin. No route, shipment, or volume is established.'
            :layer.note}</p>
          {layer.state==='not-assessed'&&<p className="atlas-scope"><strong>What would qualify:</strong> {layer.rule.criterion}</p>}
          {selectedPoint&&<p className="atlas-selection" role="status"><strong>Selected: {selectedPoint.label}</strong>
            {' · '}<button type="button" onClick={clearSelectedPoint}>Clear address selection</button></p>}
          <div className="atlas-country-buttons" role="group" aria-label="Atlas country selection">
            <button type="button" aria-pressed={!country} onClick={()=>onCountryChange('')}>All countries</button>
            {keys.map(key=><button key={key} type="button" aria-pressed={country===key} onClick={()=>apply(key)}>{geographyName(key)}</button>)}
            {country&&!mapped.has(country)&&<span>{geographyName(country)} selected outside this layer</span>}
          </div>
          {!preview&&<div role="status" className="atlas-results">{resultText}</div>}
          {((workspace&&panelOpen)||preview)&&<div className="atlas-controls atlas-workspace-search">{atlasSearch}</div>}
          {displayed.length>0&&<div className="atlas-table-wrap">
            <table className="atlas-table">
              <caption>{reviewOrigin?'Exact FDA filing evidence (origin not established)':'Geography, role and source evidence'}</caption>
              <thead><tr><th scope="col">{reviewOrigin?'Filing jurisdiction':'Geography'}</th><th scope="col">Evidence record</th></tr></thead>
              <tbody>{displayed.map(row=>{
                const href=atlasEvidenceHref(row.href,country,hash,layer.id);
                const publicFrench=layer.id==='mapped-business-address'?atlasFrenchSourceUrl(window.location.href,href):'';
                const civic=civicById.get(row.id);
                const civicHref=row.country&&civic?.country===row.country&&civic.point?.id===row.id&&matches(civic,query)
                  ?writeAtlasWorkspace(writeAtlasLocation(hash,route.page,{layer:'mapped-business-address'}),{address:row.id}):'';
                return <tr key={row.id} tabIndex={row.id===selectedPoint?.id?-1:undefined}
                ref={row.id===selectedPoint?.id?focusedRow:undefined} className={row.id===selectedPoint?.id?'atlas-selected-row':undefined}>
                <th scope="row">{row.country?
                  <button type="button" aria-pressed={country===row.country} onClick={()=>apply(row.country!)}>{geographyName(row.country)}</button>
                  :'Unassigned'}<small>{reviewOrigin?'Reported origin: not established':row.role}</small></th>
                <td><strong className="atlas-row-name" id={id+'atlas-record-'+row.id}>{row.label}</strong>
                  {row.point&&<p className="atlas-locate"><button type="button" aria-pressed={row.id===selectedPoint?.id}
                    ref={row.id===selectedPoint?.id?selectedLocateButton:undefined} onClick={()=>selectPoint(row.id===selectedPoint?.id?'':row.id)}>Locate mapped business address</button></p>}
                  <a href={publicFrench||(scopeEvidenceHref?.(href)??href)} rel={publicFrench?'noreferrer':undefined}
                    data-atlas-public-source-opener={publicFrench?row.id:undefined}
                    ref={publicFrench?node=>{if(node)franceOpeners.current.set(row.id,node);else franceOpeners.current.delete(row.id);}:undefined}
                    onClick={publicFrench?activatePublicFrenchSource:undefined}
                    data-finding-opener={publicFrench?undefined:'atlas:'+(reviewOrigin?'filing-context':layer.id)+':'+row.id}
                    aria-label={'Read atlas evidence for '+row.id} aria-describedby={id+'atlas-record-'+row.id}>Read atlas evidence <span aria-hidden="true">↗</span></a>
                  {civicHref&&<p className="atlas-locate">
                    <a href={civicHref} aria-describedby={id+'atlas-record-'+row.id}
                      ref={node=>{if(node)civicOpeners.current.set(row.id,node);else civicOpeners.current.delete(row.id);}}
                      onClick={event=>openCivicMatch(event,row.id)}>Civic address also mapped <span aria-hidden="true">↗</span></a>
                  </p>}
                  {row.measure&&<small>{row.measure.matching} of {row.measure.reviewed} reviewed {row.measure.unit}</small>}
                  <details>
                    <summary>Source and scope</summary>
                    <p>{row.publisher} · {row.locator}</p>
                    <p>{row.dateLabel}: {row.date?<time dateTime={row.date}>{row.date}</time>:'Not supplied'}</p>
                    <p>Grain: {row.grain}.</p><p>{row.limit}</p>
                  </details></td>
              </tr>;})}</tbody>
            </table>
          </div>}
        </div>
      </div>
    </div>
    {workspace&&<div className="atlas-workspace-references">
      <section className="atlas-context-card" aria-labelledby={id+'interpretation'}>
        <h3 id={id+'interpretation'}>How to read the map</h3>
        <p>Shading shows a country named in a source. A mapped civic address does not establish where a company operates. Neither shading nor an address point establishes a shipment or sales market.</p>
        {mapHelp}
        <p id={id+'basemap-scope'}>The bundled fallback adds regional reference detail when zoomed in. Boundaries, water and place names are map context, not company evidence.</p>
        <div className="atlas-basemap-switch"><label><input type="checkbox" checked={regional}
          aria-describedby={id+'basemap-scope'} onChange={e=>setRegional(e.currentTarget.checked)}/> Regional basemap detail</label></div>
      </section>
      <section className="atlas-context-card" aria-labelledby={id+'role-scope'}>
        <h3 id={id+'role-scope'}>Documented roles and filings</h3>
        <p>Change the evidence layer to compare registered or reported roles. The U.S. FDA filing jurisdiction is not a reported origin or destination. An assessed relationship needs its own source.</p>
        <AtlasLayerGuide layers={layers} active={activeLayer} onSelect={layer=>applyAtlas({layer})}/>
      </section>
      {publicPermalink&&<details className="atlas-permalink">
      <summary>Public permalink</summary>
      <p>This link excludes searches and other analysis filters. Copying your current browser address includes any submitted searches.</p>
      <label htmlFor={id+'public-permalink'}>Public workspace URL</label>
      <div><input id={id+'public-permalink'} ref={publicField} value={publicPermalink} readOnly/>
        <button type="button" onClick={()=>{publicField.current?.focus();publicField.current?.select();}}>Select permalink</button></div>
    </details>}
    </div>}
    <p className="atlas-attribution">Made with <a href="https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/" target="_blank" rel="noreferrer">Natural Earth</a> v5.1.1 · public domain, generalized de facto boundaries, not legal borders. Shading France includes its source’s separate French Guiana shape; the address rows themselves do not indicate a site there. Offline fallback engine: Leaflet 1.9.4. <a href="https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-populated-places/" target="_blank" rel="noreferrer">Natural Earth place labels</a> v5.1.2 are public-domain geographic context, not evidence records. The bundled fallback has no street or building map.</p>
    {activeLocal&&<p className="atlas-attribution">Settlement context: <a href="https://www.distributions.informationgrid.eu/trefferanzeige?docuuid=2a6c3d93-9681-42dd-8f2e-60dc96b805e6" target="_blank" rel="noreferrer">GeoBasis NRW ATKIS Basis-DLM</a> · <a href="https://www.govdata.de/dl-de/zero-2-0" target="_blank" rel="noreferrer">DL-DE Zero 2.0</a>. Generalized display, not a complete local basemap or evidence of occupancy or activity.</p>}
    {workspace&&<p className="atlas-attribution"><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noreferrer">Natural Earth public-domain terms</a>. Generalized 1:50m context: regional boundaries (v5.1.0; nine countries in this source), selected rivers and lakes (v5.0.0). For orientation only, not evidence or exact administrative, legal or water boundaries. Bundled fallback data runs offline, without street tiles.</p>}
    {layer.id==='mapped-business-address'&&<p className="atlas-attribution">German administrative entry: GeoBasis NRW / Bezirksregierung Köln · <a href="https://www.opengeodata.nrw.de/produkte/geobasis/lk/akt/gebref_txt/" target="_blank" rel="noreferrer">official catalogue and DL-DE Zero 2.0 terms</a>. ETRS89 / UTM 32N displayed on the global map in WGS 84; measured positional accuracy is unknown.</p>}
    {layer.id==='mapped-business-address'&&<p className="atlas-attribution">French administrative entries: <a href={frenchAuthorityCatalogue} target="_blank" rel="noreferrer">Base Adresse Nationale</a> (IGN/ANCT and publishing communes) · <a href={frenchAuthorityTerms} target="_blank" rel="noreferrer">Open Licence 2.0</a> · 2026-12-02 Hauts-de-Seine CSV-BAL. Source coordinates EPSG:2154; display in WGS 84. Adapted; no endorsement or measured accuracy.</p>}
    <details className="atlas-licence"><summary>Read the map engine licence</summary><pre>{leafletNotice}</pre></details>
  </section>;
}
