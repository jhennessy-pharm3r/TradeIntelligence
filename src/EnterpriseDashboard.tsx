import {type ReactNode} from 'react';
import {getDashboardScope,type DashboardChart,type DashboardMetric} from './enterprise-dashboard';
import {parseRoute,type Claim,type Release,type Route} from './model';
import {dashboardRouteHref} from './dashboard-route';
import {useAnalyticalHash,carryAnalysisParams} from './analytics/AnalyticalTable';
import './enterprise-dashboard.css';

type Props={route:Route;release:Release;visible:Claim[];geography?:string;table?:ReactNode;atlas?:ReactNode;analysis?:ReactNode};

function MetricCard({metric}:{metric:DashboardMetric}){
  const bits=<><span className="dash-stat-label">{metric.label}</span><span className={metric.value===null?'dash-stat-value dash-stat-unknown':'dash-stat-value'}>
    {metric.value===null?'Not measured':metric.value.toLocaleString('en-US')}{metric.unit&&<small>{metric.unit}</small>}
  </span><span className="dash-stat-foot">{metric.value===null?'Public evidence is incomplete':metric.value===0?'None in this evidence view':(metric.href?'Open matching evidence':'See methodology below')}</span></>;
  if(metric.href?.startsWith('#/'))return <a className="dash-stat" href={metric.href}>{bits}</a>;
  if(metric.href)return <button type="button" className="dash-stat" onClick={()=>{
    const target=document.getElementById(metric.href!.slice(1));
    target?.scrollIntoView({block:'start'});
    if(target){
      const control=target.tagName==='DETAILS'?target.querySelector<HTMLElement>('summary'):
        target.querySelector<HTMLElement>('h2,h3')??target;
      if(target instanceof HTMLDetailsElement)target.open=true;
      if(control){if(control.tabIndex<0)control.tabIndex=-1;control.focus({preventScroll:true});}
    }
  }}>{bits}</button>;
  return <div className="dash-stat">{bits}</div>;
}

function Bars({chart,geography}:{chart:DashboardChart;geography:string}){
  const hash=useAnalyticalHash();
  const key='at-chart-'+chart.id;
  const active=new URLSearchParams(hash.split('?',2)[1]).get(key);
  const setActive=(id:string)=>{
    const [path,query]=location.hash.split('?',2);
    const parameters=new URLSearchParams(query);
    parameters.set(key,id);
    const next=path+'?'+parameters.toString();
    if(location.hash!==next)location.hash=next;
  };
  const current=chart.rows.find(d=>d.id===active)??chart.rows.find(d=>d.count>0)??chart.rows[0];
  const max=Math.max(1,...chart.rows.map(d=>d.count));
  return <section className="dash-card dash-chart" aria-label={chart.title}>
    <div className="dash-card-head"><span className="dash-kicker">Distribution</span><h3>{chart.title}</h3><p>{chart.scope}</p></div>
    {chart.rows.length?<><ol className="dash-bars" aria-label={chart.title+' values'}>
      {chart.rows.map(d=><li key={d.id}><button type="button" onClick={()=>setActive(d.id)} aria-pressed={current?.id===d.id}>
        <span className="dash-bar-name">{d.label}</span><span className="dash-bar-track" aria-hidden="true">
          <svg viewBox="0 0 100 8" preserveAspectRatio="none" focusable="false"><rect width={d.count/max*100} height="8" /></svg>
        </span><strong aria-label={chart.id==='overview-topics'?d.count.toLocaleString('en-US')+' published findings':undefined}>{d.count.toLocaleString('en-US')}</strong>
      </button></li>)}
    </ol><div className="dash-insight" aria-live="polite">
      <span>{current.label}</span> {current.note}
      {current.href&&<a href={dashboardRouteHref(parseRoute(current.href),geography)}>Open {current.label.toLowerCase()} <span aria-hidden="true">↗</span></a>}
    </div></>:<p className="dash-empty">No published records match this view. Unobserved periods are not shown as zero.</p>}
  </section>;
}

export function EnterpriseDashboard({route,release,visible,geography='',table,atlas,analysis}:Props){
  if(route.record)return null;
  const model=getDashboardScope(release,route,visible);
  return <section className="enterprise-dashboard" aria-labelledby="dashboard-heading">
    <div className="dash-heading"><div>
      <p className="dash-kicker">Analytical workspace <span>·</span> {model.label}</p>
      <h2 id="dashboard-heading">Evidence monitor</h2>
      <p>{model.summary}</p>
    </div><div className="dash-vintage"><span>Evidence through</span><time dateTime={release.asOf}>{release.asOf}</time></div></div>
    {model.decisionMetrics?<section className="dash-business" aria-labelledby="business-questions">
      <h3 id="business-questions">Six executive questions</h3>
      <ul>{model.decisionMetrics.map(metric=><li key={metric.topic}>
        <a href={carryAnalysisParams(dashboardRouteHref(parseRoute(metric.href),geography),metric.href)}>
          <span className="dash-business-label">{metric.label}</span>
          <strong className={metric.value===null?'dash-business-unknown':''}>
            {metric.value===null?metric.status:metric.value.toLocaleString('en-US')} {metric.unit&&<small>{metric.unit}</small>}
          </strong>
          <span className="dash-business-note">{metric.note}</span>
          <span className="dash-business-link">Open {metric.topic==='trade'?'trade':metric.topic==='evidence'?'evidence':metric.topic} <span aria-hidden="true">↗</span></span>
        </a>
      </li>)}</ul>
    </section>:<div className="dash-stats">{model.metrics.map(metric=><MetricCard key={metric.id} metric={metric}/>)}</div>}
    {model.decisionMetrics&&<p className="dash-release-summary" aria-label="Published release counts">
      {model.metrics.map(metric=><span key={metric.id}><strong>{metric.value}</strong> {metric.label.toLowerCase()}</span>)}
    </p>}
    <div className={'dash-grid'+(!model.chart?' dash-grid-single':'')}>
      {model.chart&&<Bars key={model.chart.id} chart={model.chart} geography={geography}/>}
      {model.checks?.length?<section className="dash-card" aria-label={route.page==='overview'?'Decisions to investigate':'Evidence decision matrix'}>
        <div className="dash-card-head"><span className="dash-kicker">Interpretation</span><h3>{route.page==='overview'?'Decisions to investigate':'Evidence decision matrix'}</h3>
        <p>What has to be established before drawing a conclusion.</p></div>
        {route.page==='overview'?<table className="dash-priorities" aria-label="Investigation priorities">
          <thead><tr><th scope="col">Investigation</th><th scope="col">Evidence and next step</th></tr></thead>
          <tbody>{model.checks.map((row,i)=><tr key={row.label}><th scope="row"><span>{i+1}</span>{row.label}</th>
            <td><strong>{row.state}</strong><p>{row.note}</p>{row.href&&<a href={carryAnalysisParams(dashboardRouteHref(parseRoute(row.href),geography),row.href)}
              aria-label={'Review evidence for: '+row.label}>Review evidence ↗</a>}</td></tr>)}</tbody>
        </table>:<ul className="dash-checks">{model.checks.map(row=><li key={row.label}><div><strong>{row.label}</strong><span>{row.state}</span></div><p>{row.note}</p></li>)}</ul>}
      </section>:null}
      <details className="dash-card dash-method" id="dashboard-methodology">
        <summary><span className="dash-kicker">Method &amp; limits</span><span className="dash-method-title">How to read these numbers</span></summary>
        <ul>{model.metrics.map(m=><li key={m.id}><strong>{m.label}:</strong> {m.method}</li>)}</ul>
        <p>Published findings are not a world total. Supporting cohorts and unmeasured values are not included in canonical counts or downloads.</p>
      </details>
    </div>
    {analysis&&<div className="dash-slot" id="dashboard-specialist-analysis">{analysis}</div>}
    {atlas&&<div className="dash-slot">{atlas}</div>}
    {table&&<div className="dash-slot" id="dashboard-analytical-register">{table}</div>}
  </section>;
}
