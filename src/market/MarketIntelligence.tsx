import {useEffect,useMemo,useState} from 'react';
import {MarketRegistry} from './MarketRegistry';
import type {AtlasCountryGeometry} from '../atlas/AtlasMap';
import marketWorld from '../atlas/market-boundaries.json' with {type:'json'};
import {AtlasRenderer} from '../atlas/AtlasRenderer';
import {categories,periods,parseMarket,marketHref,facts,select,summarize,csv,type MarketFilter,type MarketIndex,type Month,type Rank,type Period} from './market-model';
import './market.css';
import {MarketWorkspaceHeading} from './MarketNavigation';
import {MarketSourceArchiveNote} from './MarketSourceArchiveNote';
// The retained Market source owns its alternate outline; Stago never needs it.
const marketGeometry=marketWorld as AtlasCountryGeometry;
const marketBoundaryCodes=new Set(marketGeometry.features.map(f=>f.properties.country).filter((c):c is string=>!!c));
const base=import.meta.env.BASE_URL+'data/';
declare const __MARKET_INDEX_SHA256__: string|null;
declare const __MARKET_STAGO_HISTORY_SHA256__: string;
const cache=new Map<string,Promise<Month>>();
const nf=new Intl.NumberFormat('en-US');
const countryNames=new Intl.DisplayNames(['en'],{type:'region'});
const country=(c:string)=>countryNames.of(c)||c;
const hash=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
let indexJob:Promise<MarketIndex>|undefined;
function loadIndex(retry:boolean){
  // A deployment pins one index for the lifetime of this document. Reuse only a
  // verified result (or its pending check), and allow retry after any failure.
  if(!indexJob){
    const job=(async()=>{
      if(!__MARKET_INDEX_SHA256__)throw Error('Market index not built');
      const r=await fetch(base+'market-index.json?v='+__MARKET_INDEX_SHA256__,retry?{cache:'reload'}:undefined);if(!r.ok)throw Error('Dataset unavailable');
      const bytes=await r.arrayBuffer();if(await hash(bytes)!==__MARKET_INDEX_SHA256__)throw Error('Market index integrity mismatch');
      const i=JSON.parse(new TextDecoder().decode(bytes)) as MarketIndex;
      if(i.schemaVersion!==1||i.tier!=='reviewed-upstream'||i.periods.length!==3||i.upstream!=='ea81fd570c6f4cadd8531dc827f17dcda5f76f5b')throw Error('Unexpected market index');
      return i;
    })();
    indexJob=job;void job.catch(()=>{if(indexJob===job)indexJob=undefined;});
  }
  return indexJob;
}
function month(p:Period,index:MarketIndex){
  if(!cache.has(p)){
    const meta=index.periods.find(x=>x.period===p);if(!meta)throw Error('Missing period');
    const job=(async()=>{const r=await fetch(base+meta.file+'?v='+meta.sha256);if(!r.ok)throw Error('Missing market shard');const bytes=await r.arrayBuffer();
      const sha=await hash(bytes);
      if(sha!==meta.sha256)throw Error('Market shard integrity mismatch');
      const d=JSON.parse(new TextDecoder().decode(bytes)) as Month;
      if(d.period!==p||d.rows.length!==meta.groups||d.rows.reduce((n,r)=>n+r[5],0)!==meta.selectedRows)throw Error('Market shard count mismatch');return d;})();
    cache.set(p,job);void job.catch(()=>{cache.delete(p);});
  }
  return cache.get(p)!;
}
function Bars({title,rows,label,onSelect}:{title:string;rows:Rank[];label:(s:string)=>string;onSelect?:(s:string)=>void}){
  const top=rows.slice(0,10),max=top[0]?.[1]??1;
  return <section className="market-panel"><h2>{title}</h2>{top.length?top.map(([key,n])=><button key={key} className="market-bar" disabled={!onSelect} onClick={()=>onSelect?.(key)}><span>{label(key)}</span><span className="market-bar-track"><i style={{width:100*n/max+'%'}}/></span><strong>{nf.format(n)}</strong></button>):<p>No matching observations.</p>}</section>;
}
const emptyDirectory:Rank[]=[];
export function MarketIntelligence({filter}:{filter:MarketFilter}){return filter.view==='registry'?<MarketRegistry filter={filter}/>:<MarketCohort filter={filter}/>;}
function MarketCohort({filter}:{filter:MarketFilter}){
  const [index,setIndex]=useState<MarketIndex>(),[loaded,setLoaded]=useState<{key:string;months:Month[]}>(),[error,setError]=useState(''),[attempt,retry]=useState(0),[local,setLocal]=useState(''),[page,setPage]=useState(0);
  const key=filter.period||'all';
  useEffect(()=>{let alive=true;setError('');loadIndex(attempt>0).then(i=>{if(alive)setIndex(i);}).catch(()=>{if(alive)setError('Market data could not be loaded.');});return()=>{alive=false;};},[attempt]);
  useEffect(()=>{if(!index)return;let alive=true;setError('');Promise.all((filter.period?[filter.period]:periods).map(p=>month(p,index))).then(months=>{if(alive)setLoaded({key,months});}).catch(()=>{if(alive)setError('Market dataset could not pass its integrity check.');});return()=>{alive=false;};},[index,key,attempt]);
  useEffect(()=>{setPage(0);setLocal('');},[filter.period,filter.origin,filter.fei,filter.code,filter.action,filter.category,filter.view]);
  const months=loaded?.key===key?loaded.months:undefined;
  const loadedPeriod=months?.length===1?months[0].period:undefined;
  const all=useMemo(()=>facts(months??[]),[months]);
  const rows=useMemo(()=>select(all,filter,loadedPeriod),[all,loadedPeriod,filter.period,filter.origin,filter.fei,filter.code,filter.action,filter.category]);
  const full=useMemo(()=>summarize(all),[all]);
  const retainedOrigin=filter.origin&&!full.maps.origin.has(filter.origin)?filter.origin:'';
  // Changing a known origin does not change the available options or labels.
  const originOptions=useMemo(()=>[...full.maps.origin.keys(),...(retainedOrigin?[retainedOrigin]:[])]
    .map(code=>({code,label:country(code)})).sort((a,b)=>a.label.localeCompare(b.label))
    .map(({code,label})=><option key={code} value={code}>{label} ({code})</option>),[full,retainedOrigin]);
  const stats=useMemo(()=>rows===all?full:summarize(rows),[rows,all,full]);
  const names=useMemo(()=>Object.assign({},...(months??[]).map(m=>m.companies)) as Record<string,string>,[months]);
  const name=(id:string)=>names[id]??'FEI '+id,product=(id:string)=>index?.labels[id]??id;
  const change=(x:Partial<MarketFilter>)=>{const current=parseMarket(location.hash)??filter;location.hash=marketHref({...current,...x});};
  const clear=()=>change({period:'',origin:'',fei:'',code:'',action:'',category:''});
  const mapValues=useMemo(()=>stats.maps.origin,[stats]);
  const mapped=useMemo(()=>new Set(mapValues.keys()),[mapValues]);
  const unavailable=[...mapped].filter(c=>!marketBoundaryCodes.has(c));
  const chooseOrigin=(origin:string)=>change({origin:filter.origin===origin?'':origin});
  const mode=filter.view,dir=mode==='companies'?stats.ranks.company:mode==='products'?stats.ranks.product:emptyDirectory;
  const q=local.trim().toLowerCase();
  const directory=useMemo(()=>{
    if(!q||(mode!=='companies'&&mode!=='products'))return dir;
    return dir.filter(([id])=>id.toLowerCase().includes(q)||(mode==='companies'?(names[id]??'FEI '+id):(index?.labels[id]??id)).toLowerCase().includes(q));
  },[dir,index,mode,names,q]);
  const visibleRecords=useMemo(()=>{
    if(!q||mode!=='records')return rows;
    return rows.filter(r=>r.join(' ').toLowerCase().includes(q)||(names[r[1]]??'FEI '+r[1]).toLowerCase().includes(q)||(index?.labels[r[2]]??r[2]).toLowerCase().includes(q));
  },[index,mode,names,q,rows]);
  const download=()=>{if(!index||!months)return;const url=URL.createObjectURL(new Blob([csv(rows,index.upstream)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='pharm3r-fda-market-intersections.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  return <div className="market-workspace">
    <MarketWorkspaceHeading filter={filter}/>
    {error?<div role="alert" className="notice">{error} No counts are published for the failed view. <button onClick={()=>retry(n=>n+1)}>Retry</button></div>:!index||!months?<p role="status">Loading the selected, integrity-checked market dataset…</p>:<>
      <div className="market-scope"><strong>Reviewed upstream data · not independent original-source replay</strong><span>{index.scope}</span></div>
      <div className="market-filters market-cohort-filters" aria-label="Market filters">
        <label>Source archive<select aria-label="Source archive" value={filter.period} onChange={e=>change({period:e.target.value as MarketFilter['period']})}><option value="">All 3 archives</option>{periods.map(p=><option key={p}>{p}</option>)}</select></label>
        <label>Reported origin<select aria-label="Reported origin" value={filter.origin} onChange={e=>change({origin:e.target.value})}><option value="">All origins</option>{originOptions}</select></label>
        <label>FDA category<select aria-label="FDA category" value={filter.category} onChange={e=>change({category:e.target.value})}><option value="">All in cohort</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        <label>FDA disposition<select aria-label="FDA disposition" value={filter.action} onChange={e=>change({action:e.target.value})}><option value="">All dispositions</option>{[...new Set([...full.maps.action.keys(),...(filter.action?[filter.action]:[])])].sort().map(a=><option key={a}>{a}</option>)}</select></label>
        <button className="market-button" onClick={clear}>Reset filters</button><button className="market-button" onClick={download}>Export cohort CSV</button>
      </div>
      {(filter.fei||filter.code)&&<div className="market-chips">{filter.fei&&<button onClick={()=>change({fei:''})}>{name(filter.fei)} · FEI {filter.fei} ×</button>}{filter.code&&<button onClick={()=>change({code:''})}>{filter.code} · {product(filter.code)} ×</button>}</div>}
      <section className="market-kpis" aria-label="Market cohort metrics">{[['FDA product-line observations',stats.total],['Reported origins',stats.origins],['Reported manufacturer FEIs',stats.feis],['FDA commodity codes',stats.codes],['FDA refusals / detentions',stats.refusal]].map(([l,n])=><div key={l}><span>{l}</span><strong>{nf.format(Number(n))}</strong><small>Current filtered cohort</small></div>)}</section>
      {(mode==='overview'||mode==='atlas')&&<section className="market-panel market-map geographic-atlas"><div className="market-panel-heading"><div><h2 id="market-map-title">Reported origin activity</h2><p id="market-map-description">Darker teal indicates more FDA lines, not customs origin or trade value. Select a country to filter the entire market workspace. {mapped.size-unavailable.length} of {mapped.size} reported origins have approximate Natural Earth boundaries. {unavailable.length>0&&<>Unmapped source codes: {unavailable.join(', ')}; retained in tables and totals.</>}</p></div>{mode==='overview'&&<a href={marketHref({...filter,view:'atlas'})}>Expand atlas ↗</a>}</div>
      <div className="market-map-grid"><div><AtlasRenderer countries={mapped} country={filter.origin} color="#407e79" countryValues={mapValues} countryGeometry={marketGeometry} expanded={mode==='atlas'} workspace={mode==='atlas'} regional={false} localPlaces={[]} points={[]} address="" onAddressSelect={()=>{}} onSelect={chooseOrigin} labelledBy="market-map-title" describedBy="market-map-description"/></div><Bars title="Leading reported origins" rows={stats.ranks.origin} label={country} onSelect={chooseOrigin}/></div></section>}
      {(mode==='overview'||mode==='atlas'||((mode==='companies'&&filter.fei)||(mode==='products'&&filter.code)))&&<div className="market-grid">
        <Bars title="Reported manufacturers" rows={stats.ranks.company} label={name} onSelect={fei=>change({fei,view:'companies'})}/>
        <Bars title="FDA commodity codes" rows={stats.ranks.product} label={s=>s+' · '+product(s)} onSelect={code=>change({code,view:'products'})}/>
        <Bars title="FDA disposition" rows={stats.ranks.action} label={s=>s} onSelect={action=>change({action})}/>
        <Bars title="Product categories" rows={stats.ranks.category} label={s=>s} onSelect={category=>change({category})}/>
        <section className="market-panel market-wide"><h2>Source-week trend</h2><div className="market-trend">{stats.ranks.week.map(([w,n])=><div key={w}><strong>{nf.format(n)}</strong><i style={{height:Math.max(3,100*n/Math.max(1,...stats.ranks.week.map(x=>x[1])))+'px'}}/><small>{w.replace('2026-','')}</small></div>)}</div><p>Archive week membership, not an arrival-date series.</p></section></div>}
      {(mode==='companies'||mode==='products')&&<section className="market-panel"><h2>{mode==='companies'?(filter.fei?name(filter.fei)+' · FEI '+filter.fei:'Reported manufacturer directory'):(filter.code?filter.code+' · '+product(filter.code):'FDA commodity-code directory')}</h2><p>{mode==='companies'?'A reported manufacturer FEI is not a corporate parent, verified operating site or importer of record.':'FDA commodity codes do not identify an exact commercial product, API, NDC or HTSUS.'}</p>
      <label className="market-search">Search current directory<input value={local} onChange={e=>{setLocal(e.target.value);setPage(0);}} placeholder={mode==='companies'?'Manufacturer name or FEI':'FDA code or description'}/></label>
      <div className="market-table-scroll"><table><thead><tr><th>{mode==='companies'?'Reported manufacturer':'FDA commodity description'}</th><th>Identifier</th><th>FDA lines</th></tr></thead><tbody>{directory.slice(page*40,(page+1)*40).map(([id,n])=><tr key={id}><td><a href={marketHref({...filter,...(mode==='companies'?{fei:id}:{code:id})})}>{mode==='companies'?name(id):product(id)}</a></td><td>{id}</td><td>{nf.format(n)}</td></tr>)}</tbody></table></div>
      <Pager count={directory.length} page={page} setPage={setPage}/><a href={marketHref({...filter,view:'records'})}>Explore contributing FDA intersections ↗</a>{mode==='companies'&&filter.fei&&<p><a href={marketHref({...filter,view:'registry'})}>Explore NDC labeler name-match candidates (not verified manufacturing) ↗</a></p>}</section>}
      {mode==='records'&&<section className="market-panel"><h2>Grouped FDA source observations</h2><p>Each row is an observed archive × manufacturer FEI × FDA code × reported origin × disposition × source-week intersection. Raw entry identifiers and filer details are not published. Local search only narrows this table; the export uses the global filters.</p><label className="market-search">Search displayed intersections<input value={local} onChange={e=>{setLocal(e.target.value);setPage(0);}}/></label><div className="market-table-scroll"><table><thead><tr>{['Archive / week','Manufacturer','FDA code','Origin','Disposition','FDA lines'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{visibleRecords.slice(page*40,(page+1)*40).map(([p,fei,code,origin,action,week,n])=><tr key={[p,fei,code,origin,action,week].join('/')}><td>{p} {week}</td><td><a href={marketHref({...filter,fei,view:'companies'})}>{name(fei)} · {fei}</a></td><td><a href={marketHref({...filter,code,view:'products'})}>{code} · {product(code)}</a></td><td><button className="market-link" onClick={()=>chooseOrigin(origin)}>{country(origin)}</button></td><td>{action}</td><td>{nf.format(n)}</td></tr>)}</tbody></table></div><Pager count={visibleRecords.length} page={page} setPage={setPage}/></section>}
      {mode==='sources'&&<section className="market-panel"><h2>Source archive inventory</h2><p>Unfiltered archive context; the market filters do not change source receipt totals. {index.rights}</p><MarketSourceArchiveNote index={index} verifiedSha256={__MARKET_INDEX_SHA256__} historicalProjectionSha256={__MARKET_STAGO_HISTORY_SHA256__}/><p><a href={index.portal}>FDA Data Dashboard</a> · <a href={index.policy}>FDA website policy</a> · <a href={'https://github.com/jhennessy-pharm3r/ImportDemo/tree/'+index.upstream}>Pinned ImportDemo source</a></p><div className="market-table-scroll"><table><thead><tr><th>Archive</th><th>Scanned lines</th><th>Selected FDA lines</th><th>Grouped rows</th><th>Source</th></tr></thead><tbody>{index.periods.map(p=><tr key={p.period}><td>{p.period}</td><td>{nf.format(p.sourceRows)}</td><td>{nf.format(p.selectedRows)}</td><td>{nf.format(p.groups)}</td><td><a href={p.sourceUrl}>Original FDA archive</a> · <a href={p.input.url}>Pinned upstream data</a></td></tr>)}</tbody></table></div>{index.periods.map(p=><details key={p.period}><summary>{p.period} · {p.weeklySources.length} upstream member receipts</summary><p>Input SHA-256 <code>{p.input.sha256}</code></p>{p.weeklySources.map(w=><p key={w.week}>{w.archiveMember} · {nf.format(w.selectedRows)} selected · SHA-256 <code>{w.uncompressedSha256}</code></p>)}</details>)}</section>}
      <footer>Market data source: FDA Import Shipment Details via reviewed ImportDemo projections. No independently verified Stago evidence is counted here. <a href={marketHref({...filter,view:'sources'})}>Provenance and methodology</a>.</footer>
    </>}
  </div>;
}
function Pager({count,page,setPage}:{count:number;page:number;setPage:(n:number)=>void}){return <div className="market-pager"><span>{count?nf.format(page*40+1)+'–'+nf.format(Math.min(count,(page+1)*40)):'0'} of {nf.format(count)} records</span><button disabled={page===0} onClick={()=>setPage(page-1)}>Previous</button><button disabled={(page+1)*40>=count} onClick={()=>setPage(page+1)}>Next</button></div>;}
