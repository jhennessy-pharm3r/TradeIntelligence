import {useLayoutEffect,useMemo,useRef,useState,type KeyboardEvent} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import {archiveCoverageMetric} from '../archive-coverage-metrics';
import {manufacturerFeiMonthCoverage} from './fei-month-coverage';
import {historicalFeiProfile} from './fei-profile';
import {history,emptyFilter,parseHistory,historyHref,selectHistory,summarizeHistory,historyCsv,historyExportReceipt,historicalDateMatches,historicalArchiveMonths,historicalArchiveYears,historicalSelectionCoverage,type HistoryFilter} from './model';
import {HistoricalOriginMap} from './HistoricalOriginMap';
import {NameReviewRegistryCheck} from './NameReviewRegistryCheck';
import {historicalDimensions,unsupportedHistoricalFilter} from './params';
import './stago-history.css';
const dimensionLabels={fei:'Reported manufacturer FEI',origin:'Reported origin',code:'FDA commodity code',disposition:'FDA disposition'};
const fmt=(n:number)=>n.toLocaleString('en-US'),names=new Intl.DisplayNames(['en'],{type:'region'}),country=(s:string)=>names.of(s)||s;
const label=(kind:string,id:string)=>kind==='fei'?(history.labels.fei as Record<string,string>)[id]+' · '+id:kind==='origin'?country(id):kind==='code'?id+' · '+(history.labels.code as Record<string,string>)[id]:id;
const all=summarizeHistory(history.rows);
const receiptsByMonth=new Map(history.months.map(m=>[m.month,m]));
const reviewedYears=new Set(history.months.map(m=>m.month.slice(0,4)));
export function StagoHistoricalTrade(){
 const hash=useAnalyticalHash(),f=parseHistory(hash),[page,setPage]=useState(0);
 const coverageTable=useRef<HTMLDivElement>(null);
 const coverageTools=useRef<HTMLDivElement>(null);
 const coverageSummary=useRef<HTMLElement>(null);
 const [coverageLayout,setCoverageLayout]=useState({tools:false,scrollable:false});
 const showCoverageEdge=(end:boolean)=>{
  const table=coverageTable.current;
  if(table)table.scrollTo({left:end?table.scrollWidth-table.clientWidth:0,behavior:'instant'});
 };
 const panCoverageHorizontally=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(event.target!==event.currentTarget||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||
    (event.key!=='ArrowLeft'&&event.key!=='ArrowRight'))return;
  const table=event.currentTarget;
  if(table.scrollWidth-table.clientWidth<=1)return;
  // Keep focused horizontal arrows and the edge controls in the same
  // immediate scroll sequence, so an older native animation cannot win.
  event.preventDefault();
  table.scrollBy({left:event.key==='ArrowRight'?40:-40,behavior:'instant'});
 };
 const rows=useMemo(()=>selectHistory(f),[f.year,f.month,f.fei,f.origin,f.code,f.disposition]),stats=useMemo(()=>summarizeHistory(rows),[rows]);
 const set=(patch:Partial<HistoryFilter>)=>{setPage(0);location.hash=historyHref(location.hash,{...parseHistory(location.hash),...patch});};
 const largestYearWeight=Math.max(1,...stats.by.year.values());
 const profile=f.fei?historicalFeiProfile(f.fei):null;
 const selectedArchiveMonths=historicalArchiveMonths.filter(m=>historicalDateMatches(m.month,f));
 // A narrow viewport can still fit this table, depending on the selected rows.
 // Observe both boxes so natural content changes and resizes are measured.
 useLayoutEffect(()=>{
  const scroller=coverageTable.current;
  const narrow=window.matchMedia('(max-width:520px)');
  const reconcile=()=>{
   const horizontal=!!scroller&&scroller.clientWidth>0&&scroller.scrollWidth>scroller.clientWidth+1;
   const vertical=!!scroller&&scroller.clientHeight>0&&scroller.scrollHeight>scroller.clientHeight+1;
   const tools=narrow.matches&&horizontal;
   const scrollable=horizontal||vertical;
   if(!tools&&coverageTools.current?.contains(document.activeElement)){
    const target=scroller?.clientWidth?scroller:coverageSummary.current;
    target?.focus({preventScroll:true});
   }
   setCoverageLayout(previous=>previous.tools===tools&&previous.scrollable===scrollable?previous:{tools,scrollable});
  };
  reconcile();
  if(!scroller)return;
  const observer=new ResizeObserver(reconcile);
  observer.observe(scroller);
  const nativeTable=scroller.querySelector('table');
  if(nativeTable)observer.observe(nativeTable);
  narrow.addEventListener('change',reconcile);
  return()=>{observer.disconnect();narrow.removeEventListener('change',reconcile);};
 },[f.year,f.month]);
 const periodCoverage=historicalSelectionCoverage(f,stats.total);
 const feiMonthScope=useMemo(()=>manufacturerFeiMonthCoverage(f),[f.year,f.month,f.fei,f.origin,f.code,f.disposition]);
 const unsupported=periodCoverage.status==='unsupported-filter';
 const hasCoverage=!unsupported&&periodCoverage.reviewedMonths>0;
 const monthOptions=historicalArchiveMonths.filter(m=>!f.year||m.month.slice(0,4)===f.year);
 const yearUnavailable=!!f.year&&!historicalArchiveYears.includes(f.year);
 const monthUnavailable=!!f.month&&!monthOptions.some(m=>m.month===f.month);
 const candidates=selectedArchiveMonths.reduce((n,m)=>n+(receiptsByMonth.get(m.month)?.candidates??0),0);
 const count=(n:number)=>hasCoverage?fmt(n):'Unknown';
 const coverageLabel=unsupported?'Requested filter is not supported by this archive selection':periodCoverage.status==='period-not-listed'?'No matching publisher-listed period':
  periodCoverage.status==='archive-not-covered'?'Archive not covered':
  periodCoverage.status==='zero-in-reviewed-selection'?'No matching observations in reviewed archives':'Observed in reviewed archives';
 const sorted=useMemo(()=>[...rows].sort((a,b)=>b[0].localeCompare(a[0])||b[5]-a[5]),[rows]);
 const showPage=Math.min(page,Math.max(0,Math.ceil(sorted.length/30)-1));
 const options=(kind:'fei'|'origin'|'code'|'disposition')=>[...all.by[kind].keys()].sort((a,b)=>label(kind,a).localeCompare(label(kind,b)));
 const download=(format:'csv'|'json')=>{
  if(!hasCoverage)return;
  const receipt=format==='json'?historyExportReceipt(f):undefined;
  if(format==='json'&&!receipt)return;
  const file=format==='csv'?new Blob([historyCsv(rows)],{type:'text/csv;charset=utf-8'}):
   new Blob([JSON.stringify(receipt,null,2)+'\n'],{type:'application/json;charset=utf-8'});
  const u=URL.createObjectURL(file),a=document.createElement('a');
  a.href=u;a.download=format==='csv'?'stago-upstream-fda-aggregate.csv':'stago-upstream-fda-aggregate-with-coverage.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
 };
 return <section className="history-workbench" aria-labelledby="stago-history-heading">
 <div className="history-head"><div><p className="kicker">TRADE INTELLIGENCE · REVIEWED UPSTREAM</p><h2 id="stago-history-heading">Historical FDA activity — reported manufacturer identities</h2><p>All-industry archive observations selected by ImportDemo's ten reported manufacturer FEIs. This is not a confirmed historical Stago ownership or shipment cohort.</p></div><div className="history-exports" role="group" aria-label="Historical archive downloads"><button type="button" onClick={()=>download('json')} disabled={!hasCoverage}>Export rows and coverage (JSON)</button><button type="button" onClick={()=>download('csv')} disabled={!hasCoverage}>Export filtered aggregate CSV (rows only)</button></div></div>
 <p className="history-boundary">Separate from the independently verified FDA refusal register below. Evidence-jurisdiction and Atlas address filters do not apply to these reported origins.</p>
 <div className="history-filters"><label>Source archive year<select aria-label="Source archive year" value={f.year} onChange={e=>set({year:e.target.value,month:''})}><option value="">All years</option>{yearUnavailable&&<option value={f.year} disabled>Year not in inventory</option>}{historicalArchiveYears.map(y=><option key={y}>{y}</option>)}</select></label><label className="history-archive-month">Source archive month<select aria-label="Source archive month" value={f.month} onChange={e=>set({month:e.target.value})}><option value="">All listed months</option>{monthUnavailable&&<option value={f.month} disabled>Month does not match inventory or year</option>}{monthOptions.map(m=><option key={m.month} value={m.month}>{m.month}{m.reviewed?'':' · Not covered'}</option>)}</select></label>
 {historicalDimensions.map(k=><label key={k}>{dimensionLabels[k]}<select aria-label={dimensionLabels[k]} aria-invalid={f[k]===unsupportedHistoricalFilter||undefined} value={f[k]} onChange={e=>set({[k]:e.target.value})}><option value="">All</option>{f[k]===unsupportedHistoricalFilter&&<option value={unsupportedHistoricalFilter} disabled>Check selection</option>}{options(k).map(id=><option key={id} value={id}>{label(k,id)}</option>)}</select></label>)}<button onClick={()=>set(emptyFilter)}>Reset historical filters</button></div>
 {(unsupported||f.fei||f.year||f.month||!stats.total)&&<p className="history-boundary" role="status" aria-label="Selected archive coverage"><strong>{coverageLabel}.</strong> {unsupported?'The link includes an unrecognized or conflicting archive filter. Choose an available value or reset the historical filters. This is not a reviewed zero.':periodCoverage.status==='period-not-listed'?'The selected archive date is not in the publisher inventory or conflicts with the selected year. Choose a listed period or reset the date filters.':hasCoverage?<>{periodCoverage.reviewedMonths} of {periodCoverage.listedMonths} publisher-listed months are in the reviewed upstream selection. {periodCoverage.unreviewedMonths>0&&<>{periodCoverage.unreviewedMonths} {periodCoverage.unreviewedMonths===1?'month remains':'months remain'} unknown. </>}{!stats.total&&<>Zero refers only to the selected filters and reviewed upstream manufacturer population, not to physical shipments, company or importer activity. The CSV contains no data rows; the JSON includes the coverage.</>}</>:<>This period is listed by FDA but has no reviewed archive in this manufacturer dataset. Activity is unknown, not zero.</>} {!hasCoverage&&'Counts and export are unavailable.'}</p>}
 <div className={hasCoverage?"history-metrics":"history-metrics history-metrics-unknown"}><div><small>FEI-selected FDA line observations</small><strong>{count(stats.total)}</strong><span>Filtered archive occurrences</span></div><div><small>Reported manufacturer FEIs</small><strong>{count(stats.by.fei.size)}</strong><span>Not distinct corporate groups</span></div><div><small>Reported origin countries</small><strong>{count(stats.by.origin.size)}</strong><span>Not customs legal origin</span></div><div><small>Name-review candidates</small><strong>{count(candidates)}</strong><span>Time filter only; excluded from FEI metrics</span></div></div>
 {hasCoverage&&!!rows.length&&<HistoricalOriginMap counts={stats.by.origin} selected={f.origin} onSelect={origin=>set({origin:origin===f.origin?'':origin})}/>}
 {profile&&<section className="history-boundary" aria-label="Selected FEI source links"><strong>Selected reported FEI {profile.fei}</strong> · {profile.readerState==='facility'?'Independently checked weekly FDA address record':profile.readerState==='unresolved'?'Weekly FDA address unresolved':'No exact reader in the checked weekly FEI cohort'}. {profile.facilityHref&&<a data-finding-opener={'history-fei:'+profile.fei} href={profile.facilityHref}>Open FDA facility record ↗</a>} <p>Exact identifier navigation only; this does not establish historical site ownership, activity or physical shipments.</p></section>}
 {hasCoverage&&<div className="history-chart"><h3>Source archive year</h3>{historicalArchiveYears.map(y=>{
  const selectedYear=f.year||f.month.slice(0,4);
  const withinSelection=!selectedYear||selectedYear===y;
  const n=stats.by.year.get(y)??0;
  const yearCovered=withinSelection&&reviewedYears.has(y);
  return <button key={y} aria-pressed={selectedYear===y} onClick={()=>set({year:selectedYear===y?'':y,month:''})}><span>{y}</span><i style={{width:(yearCovered?n:0)/largestYearWeight*100+'%'}}/><strong>{!withinSelection?'Not selected':yearCovered?fmt(n):'Unknown'}</strong></button>;
 })}<p>Unreviewed months are excluded, not counted as zero. Counts are repeated archive observations, not arrival-date or unique physical shipment counts.</p></div>}
 {!!rows.length&&<><div className="history-rank-grid">{(['origin','fei','code','disposition'] as const).map(k=><section key={k}><h3>{({origin:'Reported origins',fei:'Reported manufacturers',code:'FDA commodity codes',disposition:'FDA dispositions as reported'})[k]}</h3>{stats.rank[k].slice(0,8).map(([id,n])=><button key={id} onClick={()=>set({[k]:f[k]===id?'':id})}><span>{label(k,id)}</span><strong>{fmt(n)}</strong></button>)}</section>)}</div>
 <h3>Contributing grouped FDA observations</h3><div className="history-table"><table><thead><tr>{['Source archive','Reported FEI','Reported origin','FDA code','FDA disposition','Line observations'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{sorted.slice(showPage*30,showPage*30+30).map(r=><tr key={r.slice(0,5).join('/')}><td>{r[0]}</td><td>{r[1]}</td><td>{country(r[2])}</td><td>{r[3]}</td><td>{r[4]}</td><td>{fmt(r[5])}</td></tr>)}</tbody></table></div><div className="history-pager"><span>{fmt(rows.length)} grouped records</span><button disabled={!showPage} onClick={()=>setPage(showPage-1)}>Previous</button><button disabled={(showPage+1)*30>=rows.length} onClick={()=>setPage(showPage+1)}>Next</button></div></>}
 <details><summary ref={coverageSummary}>Source coverage and duplicate reconciliation</summary><p>{archiveCoverageMetric.current.receiptMonths} of {archiveCoverageMetric.current.listedMonths} publisher-listed months have upstream archive receipts. Unknown: {archiveCoverageMetric.current.unknownMonths.join(', ')}. {fmt(history.audit.sourceRows)} original-source rows reported scanned upstream. Across the full unfiltered upstream set: {fmt(history.audit.archiveRows)} archive observations, {fmt(history.audit.distinctPayloadRows)} distinct member digest + original row keys and {fmt(history.audit.distinctEntryLineIds)} distinct FDA entry/doc/line identifiers. None is a count of unique shipments. {fmt(history.audit.exactDistinctPayloadRows)} distinct member-row keys in the exact-FEI selection, versus {fmt(history.audit.exact)} archive occurrences ({fmt(history.audit.exact-history.audit.exactDistinctPayloadRows)} repeated payload occurrences). These full-cohort counts are not inferred deduplicated counts for any active filter.</p>
 {feiMonthScope&&<p data-testid="history-fei-month-scope"><strong>Selected manufacturer IDs by archive month:</strong> {feiMonthScope.positiveSlots===null||feiMonthScope.noRetainedRowSlots===null
  ?<>{feiMonthScope.listedSlots===1?'The selected pair is unknown':<>All {fmt(feiMonthScope.listedSlots)} selected pairs are unknown</>}</>
  :<>{fmt(feiMonthScope.listedSlots)} selected {feiMonthScope.listedSlots===1?'pair':'pairs'}: {fmt(feiMonthScope.positiveSlots)} with retained rows, {fmt(feiMonthScope.noRetainedRowSlots)} with no retained row in the reviewed selection, and {fmt(feiMonthScope.unknownSlots)} unknown</>}; this check uses date and manufacturer only, not reported origin, FDA code, or disposition (<a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/50966a678fbe1a6fbb3c9af0eef43441fa145ffa/lanes/c03-archive-role-month-reconciliation/README.md">coverage method</a>).</p>}
 <p>The checked manufacturer FEI, reported origin and FDA code subtotals matched the pinned ImportDemo summary. These are three views of the same archive observations, not totals to add together.</p>
 <p>The October and November 2024 receipts report a file with identical contents in both archives. This aggregate check cannot tell which repeated rows match your filters, so filtered totals and CSVs keep the reported archive counts without subtracting repeats. <a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/263706a6f0290810547e0d3d5d1ae6bdf809e551/lanes/c03-archive-marginal-overlap/README.md">See the aggregate check and its limits</a>.</p>
 <p><a href={'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+history.upstreamCommit+'/data/stago/historical/coverage.json'}>Pinned source receipt</a> · <a href="https://www.fda.gov/about-fda/performance-data/fda-data-dashboard">FDA data dashboard</a>. Original-byte independent replay remains outstanding; no entry, filer, port, exact product or material data are published here.</p><p>Coverage is by archive month. These FDA source totals and upstream selections respond only to the archive year and month, not to the manufacturer, origin, commodity code or disposition filters.</p>
 <NameReviewRegistryCheck/>
 <div className="history-coverage-scroll-tools" ref={coverageTools} hidden={!coverageLayout.tools}>
  <p>More columns: scroll sideways or use the buttons. <span id="archive-coverage-scroll-help">When the table is focused, use arrow keys to scroll.</span></p>
  <button type="button" aria-label="First columns of archive coverage" aria-controls="archive-coverage-scroll" onClick={()=>showCoverageEdge(false)}>First columns</button>
  <button type="button" aria-label="Last columns of archive coverage" aria-controls="archive-coverage-scroll" onClick={()=>showCoverageEdge(true)}>Last columns</button>
 </div>{selectedArchiveMonths.length?<div className="history-table history-coverage-table" id="archive-coverage-scroll" ref={coverageTable} onKeyDown={panCoverageHorizontally} tabIndex={0} role="region" aria-label="Archive coverage table scroll area" aria-describedby={coverageLayout.scrollable?'archive-coverage-scroll-help':undefined}><table aria-label="Coverage by FDA archive month"><thead><tr><th scope="col">Archive</th><th scope="col">Receipt</th><th scope="col">FDA source lines</th><th scope="col">FEI selections</th><th scope="col">Name review</th></tr></thead><tbody>{selectedArchiveMonths.map(({month})=>{
  const receipt=receiptsByMonth.get(month);
  return <tr key={month}><th scope="row">{month}</th><td>{receipt?'Reviewed upstream':'Unknown — not covered'}</td>
  <td>{receipt?fmt(receipt.sourceRows):'Unknown'}</td><td>{receipt?fmt(receipt.exact):'Unknown'}</td><td>{receipt?fmt(receipt.candidates):'Unknown'}</td></tr>;
 })}</tbody></table></div>:<p>No publisher-listed archive months match the selected date.</p>}</details>
 </section>;
}
