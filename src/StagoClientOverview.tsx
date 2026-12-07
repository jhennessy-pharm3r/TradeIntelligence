import {useId,useMemo,useRef,type MouseEventHandler,type ReactNode,type Ref} from 'react';
import {AtlasMap} from './atlas/AtlasMap';
import {readAtlasLocation,readAtlasWorkspace,writeAtlasWorkspace} from './atlas/atlas-location';
import {frenchAuthorityCatalogue,frenchAuthorityTerms} from './atlas/fr-ban-address-atlas';
import {geographyName,selectAtlasCohort} from './atlas/geographic-atlas-model';
import {carryAnalysisParams} from './analytics/AnalyticalTable';
import {dashboardRouteHref} from './dashboard-route';
import {getDashboardScope} from './enterprise-dashboard';
import {Bars} from './EnterpriseDashboard';
import {ExecutiveCoverage} from './ExecutiveCoverage';
import {parseRoute,type Claim,type Release,type Route} from './model';
import {ProductNetwork} from './ProductNetwork';
import type {Product360Graph} from './product-360';
import {preserveInvestigationScope} from './stago-investigation-scope';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {productRegisterCoverage} from './product-register-coverage';
import './stago-client-overview.css';

declare const __RELEASE_CONTENT_SHA256__:string;
const previewColor='#578f8c';
const noLocalPlaces:[]=[];

function OverviewAtlasPreview({release,route,geography,atlasHref}:{release:Release;route:Route;geography:string;atlasHref:string}){
  const id=useId();
  const {layer:layerId,search}=readAtlasLocation(atlasHref,route.page);
  const atlas=useMemo(()=>{
    const layer=selectAtlasCohort(release,route,geography,__RELEASE_CONTENT_SHA256__).find(item=>item.id===layerId);
    const query=search.trim().toLowerCase();
    const rows=layer?.inCountry.filter(row=>!query||[row.label,row.country??'',geographyName(row.country),row.id,row.publisher,...(row.searchAliases??[])].some(value=>value.toLowerCase().includes(query)))??[];
    const countries=new Set(rows.flatMap(row=>row.country?[row.country]:[]));
    const points=rows.flatMap(row=>row.point?[row.point]:[]);
    return {layer,rows,countries,points};
  },[release,route,geography,layerId,search]);
  const {layer,rows,countries,points}=atlas;
  if(!layer)return null;
  const mapped=rows.filter(row=>row.country!==null).length;
  const countText=layer.id==='filed-address'?`${mapped} filed address ${mapped===1?'row':'rows'}`
    :layer.id==='mapped-business-address'?`${mapped} mapped business ${mapped===1?'address':'addresses'}`
    :layer.id==='market-register'?`${mapped} register source ${mapped===1?'group':'groups'}`
    :layer.id==='reported-market-role'?`${mapped} regulatory ${mapped===1?'notice':'notices'}`
    :`${mapped} FDA refusal ${mapped===1?'line':'lines'}`;
  const unassigned=rows.length-mapped;
  const summary=layer.state==='not-assessed'?'Not assessed. No eligible rows to map.'
    :layer.state==='outside-filter'?'This layer does not apply to the current evidence filters.'
    :mapped===0&&unassigned===0?'No matching rows in this layer; not evidence of absence.'
    :countText+(unassigned?` · ${unassigned} unassigned ${unassigned===1?'FEI':'FEIs'}`:'');
  const shapeKey=layer.rule.geometry==='administrative-point'?'Address point':layer.rule.geometry==='country'?'Country named in source':'Basemap context only';
  const chosenAddress=readAtlasWorkspace(atlasHref).address;
  const openCountry=(country:string)=>{
    const [base,query]=writeAtlasWorkspace(atlasHref,{address:''}).split('?',2);
    const params=new URLSearchParams(query);
    params.set('geo',country);
    window.location.hash=base+'?'+params.toString();
  };

  return <div className="sco-atlas-preview">
    <div className="sco-atlas-context"><h3 id={id+'layer'}>{layer.label}<span className="sco-atlas-sr"> · map</span></h3><p id={id+'summary'}>{summary}</p></div>
    <AtlasMap countries={countries} country={geography} color={previewColor}
      expanded={false} workspace={false} regional={false} localPlaces={noLocalPlaces} points={points}
      address={points.some(point=>point.id===chosenAddress)?chosenAddress:''}
      labelledBy={id+'layer'} describedBy={id+'summary'}
      onSelect={openCountry} onAddressSelect={address=>{window.location.hash=writeAtlasWorkspace(atlasHref,{address});}}/>
    <div className="sco-atlas-legend">
      <span className={layer.rule.geometry==='administrative-point'?'sco-atlas-point':layer.rule.geometry==='country'?'sco-atlas-country':undefined}>{shapeKey}</span>
      <span>Natural Earth · Leaflet</span>
    </div>
    {countries.has('FR')&&layer.rule.geometry==='country'&&<p className="sco-atlas-caveat">France’s outline includes French Guiana; the colour does not document evidence there.</p>}
    {points.length>0&&<p className="sco-atlas-caveat">{countries.has('FR')&&<><a href={frenchAuthorityCatalogue} target="_blank" rel="noreferrer">Base Adresse Nationale (IGN/ANCT and publishing communes)</a> · <a href={frenchAuthorityTerms} target="_blank" rel="noreferrer">Open Licence 2.0</a>. </>}{countries.has('DE')&&<>GeoBasis NRW / Bezirksregierung Köln · <a href="https://www.opengeodata.nrw.de/produkte/geobasis/lk/akt/gebref_txt/" target="_blank" rel="noreferrer">DL-DE Zero 2.0</a>. </>}Points show the filed address, not site activity.</p>}
  </div>;
}

type Props={
  release:Release;route:Route;visible:Claim[];geography:string;
  // The route shell still supplies the full workspace element. The summary never mounts it.
  atlas?:ReactNode;networkHref:string;atlasHref:string;investigationGraph?:Product360Graph;
  onNetworkEntry?:MouseEventHandler<HTMLAnchorElement>;atlasEntryRef?:Ref<HTMLAnchorElement>;children?:ReactNode;
};
// Keep the full evidence-grain label available to assistive technology while
// avoiding broken words in the three narrow mobile KPI columns.
const smallMetric={
  organization:['FDA establishment IDs','FDA IDs','Filed IDs, not sites'],
  products:['Catalogue references','Catalogue refs','Refs, not products'],
  trade:['FDA archive records','FDA records','Rows, not shipments'],
  partners:['External roles','External roles','Roles, not firms'],
  regulation:['Rules that apply','Rules that apply','No firm assessment'],
  evidence:['Public sources','Public sources','Not full coverage'],
} as const;

export function StagoClientOverview({release,route,visible,geography,networkHref,atlasHref,onNetworkEntry,atlasEntryRef,children,investigationGraph}:Props){
  const id=useId(),method=useRef<HTMLDetailsElement>(null);
  const showLimits=()=>{
    const panel=method.current;if(!panel)return;
    panel.open=true;panel.scrollIntoView({block:'start'});
    panel.querySelector('summary')?.focus({preventScroll:true});
  };
  const model=getDashboardScope(release,route,visible),hash=useAnalyticalHash();
  const link=(href:string)=>{
    const target=carryAnalysisParams(dashboardRouteHref(parseRoute(href),geography),href);
    return investigationGraph?preserveInvestigationScope(hash,target)??hash:target;
  };
  const registers=productRegisterCoverage({...route,page:'products',record:''}).filter(row=>row.inView>0);
  const catalogue=model.decisionMetrics?.find(metric=>metric.topic==='products');
  if(route.page!=='overview'||route.record)return null;
  return <section className="stago-client-overview" aria-label="Evidence monitor">
    {!investigationGraph&&<section className="sco-metrics" aria-label="Executive decision KPIs">
      <div className="sco-metric-caption"><div><h2>Stago at a glance</h2><p>{model.summary} <span className="sco-summary-limit">Counts describe the records in view, not the full company footprint.</span></p></div>
        <div className="sco-metric-tools"><p className="sco-asof">Evidence through <time dateTime={release.asOf}>{release.asOf}</time></p>
        <button className="sco-limit-link" type="button" onClick={showLimits}>Source notes</button></div></div>
      <ul>{model.decisionMetrics?.map(metric=><li key={metric.topic}>
        <a href={link(metric.href)}>
          <span className="sco-metric-label sco-short-copy" aria-hidden="true">{smallMetric[metric.topic][1]}</span><span className="sco-mobile-a11y">{smallMetric[metric.topic][0]}</span><span className="sco-metric-label sco-full-copy">{metric.label}</span>
          <strong className={metric.value===null?'sco-unmeasured':undefined}>{metric.value===null?metric.status:metric.value.toLocaleString('en-US')}{metric.unit&&<> <small className="sco-full-copy">{metric.unit}</small></>}</strong>
          {metric.topic==='trade'&&metric.value!==null&&<span className="sco-trade-brief" aria-hidden="true">Upstream FDA records. Company shipments, ownership and refusal rates are not measured.</span>}
          <span className={'sco-metric-note'+(metric.topic==='trade'&&metric.value!==null?' sco-trade-full':'')}>{metric.note}</span>
          <span aria-hidden="true" className="sco-short-copy sco-short-note">{metric.topic==='trade'&&metric.value===null?'No shipment volume':smallMetric[metric.topic][2]}</span>
        </a>
      </li>)}</ul>
    </section>}

    <div className="sco-split sco-visuals">
      <section className="sco-card sco-network" aria-labelledby={id+'network'}>
        <div className="sco-card-head"><div><p className="sco-eyebrow">Connections</p><h2 id={id+'network'}>Global relationship network</h2>
          <p>Choose a record type, then follow the evidence behind a connection.</p></div>
          <a className="sco-action" href={networkHref} onClick={onNetworkEntry}>Explore the network</a></div>
        <div className="sco-visual-body" role="region" aria-label="Network diagram and record controls" tabIndex={0}><ProductNetwork release={release} route={route} overview investigationGraph={investigationGraph}/></div>
      </section>
      <section className="sco-card sco-geography" aria-labelledby={id+'atlas'}>
        <div className="sco-card-head"><div><p className="sco-eyebrow">Geography</p><h2 id={id+'atlas'}>Global evidence map</h2>
          <p><strong>{geography?geographyName(geography):'All countries'}</strong> · <span className="sco-atlas-scope-wide">record geography, not operations or shipments.</span><span className="sco-atlas-scope-short">not sites or shipments.</span></p></div>
          <a className="sco-action" href={atlasHref} ref={atlasEntryRef}>{atlasEntryRef?'Open geographic workspace':'Explore the atlas'}</a></div>
        <div className="sco-visual-body">{investigationGraph&&<p className="notice"><strong>Separate location context.</strong> Company, product and material selections do not filter these map locations. A shared place does not establish a product, material or trade connection.</p>}<OverviewAtlasPreview release={release} route={route} geography={geography} atlasHref={atlasHref}/></div>
      </section>
    </div>

    {!investigationGraph&&<><div className="sco-split">
      <section className="sco-card sco-priorities" aria-labelledby={id+'priorities'}>
        <div className="sco-card-head"><div><p className="sco-eyebrow">Next steps</p><h2 id={id+'priorities'}>Priority investigations</h2>
          <p>Find the missing evidence before drawing a company or regulatory conclusion.</p></div></div>
        <table className="sco-priority-table" aria-label="Investigation priorities"><thead><tr><th scope="col">Investigation</th><th scope="col">Evidence and next step</th></tr></thead>
          <tbody>{model.checks?.map((row,i)=><tr key={row.label}><th scope="row"><span>{i+1}</span>{row.label}</th><td><strong>{row.state}</strong><p>{row.note}</p>
            {row.href&&<a href={link(row.href)} aria-label={'Review evidence for: '+row.label}>Review evidence <span aria-hidden="true">↗</span></a>}
          </td></tr>)}</tbody>
        </table>
        <div className="sco-card-foot"><a className="sco-action" href={dashboardRouteHref({...route,page:'regulation',record:''},geography)}>Open regulatory exposure</a></div>
      </section>
      <section className="sco-card sco-coverage" aria-labelledby={id+'coverage'}>
        <div className="sco-card-head"><div><p className="sco-eyebrow">Product evidence</p><h2 id={id+'coverage'}>Worldwide catalogue coverage</h2>
          <p>Catalogue references and regulatory register records are separate. Neither is a complete product portfolio.</p></div></div>
        <div className="sco-coverage-body">{catalogue&&<p className="sco-coverage-total"><strong>{catalogue.value?.toLocaleString('en-US')??'Not measured'}</strong> distinct catalogue references in this evidence view</p>}
          <h3>Regulatory registers with matching evidence</h3>
          {registers.length?<ul>{registers.map(row=><li key={row.jurisdiction}><a href={dashboardRouteHref(row.target,geography)}>{row.country}</a><span>{row.inView.toLocaleString('en-US')} {row.inView===1?row.singular:row.plural}</span></li>)}</ul>:
            <p>No reviewed register records match this selection. That does not establish market absence.</p>}
        </div>
        {catalogue&&<div className="sco-card-foot"><a className="sco-action" href={link(catalogue.href)}>Open catalogue evidence</a></div>}
      </section>
    </div>

    <div className="sco-secondary">
      {model.chart&&<Bars chart={model.chart} geography={geography}/>}
      <details className="sco-card sco-method" id="dashboard-methodology" ref={method}><summary>How to read these numbers</summary>
        <ul>{model.decisionMetrics?.map(metric=><li key={metric.topic}><strong>{metric.label}</strong> {metric.note}</li>)}</ul>
        <ul>{model.metrics.map(metric=><li key={metric.id}><strong>{metric.label}:</strong> {metric.method}</li>)}</ul>
        <p>Supporting source cohorts and unmeasured values are not included in published findings or their exports.</p>
      </details>
    </div>
    <ExecutiveCoverage release={release} route={route} visible={visible}/></>}
    {children}
  </section>;
}
