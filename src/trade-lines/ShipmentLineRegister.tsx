import {useEffect,useMemo,useRef} from 'react';
import {AnalyticalTable,useAnalyticalHash} from '../analytics/AnalyticalTable';
import {analyticalFacets,analyticalSelection,analysisViewHref,parseAnalysisView,type AnalyticalRow} from '../analytics/analytical-table';
import {columns,facets,distribution,shipmentScope,shipmentDetailHref,shipmentDetailId,shipmentDataset,shipmentReceipt,shipmentLimit} from './model';
import {originalReplay} from './original-replay';
import './shipment-lines.css';

const format=(n:number)=>n.toLocaleString('en-US');
const upstream='https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+shipmentReceipt.upstreamCommit+'/data/regulated/stago_import_lines.json';
const names:Record<string,string>={FR:'France',IE:'Ireland',US:'United States',DE:'Germany',NL:'Netherlands',CN:'China',IT:'Italy',TW:'Taiwan',SK:'Slovakia',CA:'Canada'};
function Bars({title,rows,field,onSelect,active,label=(x:string)=>x,chronological=false}:{title:string;rows:readonly AnalyticalRow[];field:string;onSelect:(value:string)=>void;active?:string;label?:(x:string)=>string;chronological?:boolean}){
  const values=distribution(rows,field);
  if(chronological)values.sort((a,b)=>a.value.localeCompare(b.value));
  const visible=values.slice(0,12),max=Math.max(1,...visible.map(d=>d.count));
  return <section className="shipment-chart" aria-label={title}>
    <h4>{title}</h4>
    {visible.length?<ol>{visible.map(d=><li key={d.value}><button type="button" onClick={()=>onSelect(d.value)} aria-pressed={active===JSON.stringify(d.value)}>
      <span>{label(d.value)}</span><span className="shipment-bar-track" aria-hidden="true"><span style={{width:(d.count/max*100)+'%'}}/></span><strong>{format(d.count)}</strong>
    </button></li>)}</ol>:<p>No matching observations.</p>}
    {values.length>visible.length&&<small>Top {visible.length} of {values.length} observed values; all available in the register.</small>}
  </section>;
}
export function ShipmentLineRegister({q,jurisdiction}:{q:string;jurisdiction:string}){
  const hash=useAnalyticalHash();
  const rows=useMemo(()=>shipmentScope(q,jurisdiction).map(row=>({...row,detail:{
    href:shipmentDetailHref('#/trade'+(q||jurisdiction?'?'+new URLSearchParams({...q?{q}:{},...jurisdiction?{country:jurisdiction}:{}}).toString():''),row.id),
    label:'Inspect FDA archive observation '+row.id,
  }})),[q,jurisdiction]);
  const available=useMemo(()=>analyticalFacets(rows,facets),[rows]);
  const view=parseAnalysisView(hash,shipmentDataset,columns,available);
  const {filtered}=analyticalSelection(rows,columns,view);
  const selectedId=shipmentDetailId(hash);
  const detail=filtered.find(row=>row.id===selectedId);
  const detailHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(detail)detailHeading.current?.focus({preventScroll:true});},[selectedId,!!detail]);
  const apply=(key:string,value:string)=>{
    const current=location.hash;
    const prior=parseAnalysisView(current,shipmentDataset,columns,available);
    const filters={...prior.filters};
    const v=JSON.stringify(value);
    if(filters[key]===v)delete filters[key];else filters[key]=v;
    const target=analysisViewHref(current,shipmentDataset,{...prior,filters,page:1},columns);
    if(target!==current)location.hash=target;
  };
  const close=()=>{
    const p=new URLSearchParams(location.hash.split('?',2)[1]);
    p.delete('at-shipment-line');location.hash='#/trade'+(p.size?'?'+p.toString():'');
  };
  const exact=filtered.filter(r=>r.cells.match==='Exact manufacturer-FEI match').length;
  const originCount=new Set(filtered.map(r=>r.cells.origin)).size;
  const feiCount=new Set(filtered.map(r=>r.cells.fei)).size;
  return <section className="shipment-workspace" id="shipment-line-register" aria-labelledby="shipment-heading">
    <header className="shipment-head"><p className="dash-kicker">Historical trade intelligence · upstream-reported</p>
      <h3 id="shipment-heading">FDA Shipment Details — historical line register</h3>
      <p>Investigate reported manufacturer FEIs, FDA origin fields and product codes across actual archive rows. <strong>Not physical shipment counts.</strong> Selected fields in {originalReplay.monthCount} archive months have been checked directly against the original FDA ZIPs; the other months remain upstream-reported. Independent selection recall and reuse review remain outstanding.</p>
    </header>
    <div className="shipment-kpis" aria-label="Filtered upstream observation counts">
      <div><span>Archive observations</span><strong data-testid="shipment-observation-count">{format(filtered.length)}</strong><small>In current register selection</small></div>
      <div><span>Exact FEI matches</span><strong>{format(exact)}</strong><small>Upstream identity selection</small></div>
      <div><span>Name-review candidates</span><strong>{format(filtered.length-exact)}</strong><small>Do not promote to confirmed</small></div>
      <div><span>Reported origin codes</span><strong>{format(originCount)}</strong><small>{format(feiCount)} distinct reported FEIs</small></div>
    </div>
    <div className="shipment-source">
      <strong>{shipmentReceipt.periods.length} / {shipmentReceipt.periods.length+shipmentReceipt.unknown.length} archive months</strong> · Missing {shipmentReceipt.unknown.join(', ')} remain unknown.
      <p>Full pinned cohort: {format(shipmentReceipt.counts.archiveObservations)} archive observations, {format(shipmentReceipt.counts.distinctPayloadRows)} distinct member-payload/row keys, and {format(shipmentReceipt.counts.distinctEntryLineIds)} distinct FDA entry/doc/line identifiers. Repeats are retained with counts in record details, not silently merged or counted as physical shipments.</p>
      <p>The global evidence-jurisdiction filter applies (United States), and page search applies to the listed source fields. Atlas geography does not imply FDA origin; choose the separate reported-origin filter here.</p>
      <p data-testid="shipment-original-replay">Direct original-source replay: {originalReplay.monthCount} months, {format(originalReplay.selectedCount)} selected observation locators checked. {originalReplay.canonicalAdmissions} canonical admissions. <a href={originalReplay.acquisitionRun} target="_blank" rel="noreferrer">Inspect first verified acquisition receipt (new tab)</a> · <a href={originalReplay.batchRun} target="_blank" rel="noreferrer">Inspect three-archive replay and rule audit (new tab)</a>. {originalReplay.currentRuleMonths} months also reconciled against the current pinned manufacturer-only selection rule ({format(originalReplay.currentRuleSelected)} locators); this does not establish historical policy, complete entity recall or relationships.</p>
      <a href={upstream} target="_blank" rel="noreferrer">Inspect pinned upstream row dataset (new tab)</a>
    </div>
    <div className="shipment-charts">
      <Bars title="FDA reported origin" rows={filtered} field="origin" active={view.filters.origin} label={v=>(names[v]?names[v]+' · ':'')+v} onSelect={v=>apply('origin',v)}/>
      <Bars title="Declared manufacturer FEI" rows={filtered} field="fei" active={view.filters.fei} onSelect={v=>apply('fei',v)}/>
      <Bars title="Archive observation history" rows={filtered} field="year" active={view.filters.year} chronological onSelect={v=>apply('year',v)}/>
    </div>
    <p className="shipment-note">Select a bar to filter every chart, metric and the register. Chart years refer to archive months, not normalized arrival or transaction dates. Missing months are not zero.</p>
    {selectedId&&<article className="shipment-detail" aria-label="Selected archive observation">
      <div className="shipment-detail-head"><h4 ref={detailHeading} tabIndex={-1}>{detail?String(detail.cells.manufacturer):'Observation outside the current filters'}</h4><button type="button" onClick={close}>Close record</button></div>
      {detail?<><p><strong>{detail.id}</strong> · {String(detail.cells.match)} · Upstream reported; {String(detail.cells.sourceReplay)}. Independent selection recall and release review remain outstanding.</p>
        <dl>{columns.map(col=><div key={col.key}><dt>{col.label}</dt><dd>{col.key==='sourceArchive'?<a href={String(detail.cells[col.key])} rel="noreferrer" target="_blank">Original FDA monthly ZIP (new tab)</a>:String(detail.cells[col.key])}</dd></div>)}</dl>
        <p>{shipmentLimit}</p></>:<p>Clear incompatible filters or return to the preceding selection to inspect this observation.</p>}
    </article>}
    <AnalyticalTable id={shipmentDataset} title="Upstream FDA archive observations" rows={rows} columns={columns} facets={facets}
      scope={{cohort:'supporting',grain:'One upstream archive-member source-row observation; repeated payloads retained',releaseId:'importdemo-'+shipmentReceipt.upstreamCommit.slice(0,12),
        context:{upstreamCommit:shipmentReceipt.upstreamCommit,sourceBlob:shipmentReceipt.sourceBlob,coverageBlob:shipmentReceipt.coverageBlob,evidenceJurisdiction:jurisdiction||null,pageSearchApplied:!!q,directOriginalReplayMonths:originalReplay.archives.map(a=>a.month).join(','),directOriginalReplaySelectedLocators:originalReplay.selectedCount,currentPinnedRuleAuditMonths:originalReplay.currentRuleMonths,currentPinnedRuleAuditLocators:originalReplay.currentRuleSelected,independentSelectionRecall:false,reuseCleared:false},limit:shipmentLimit}}
      empty="No upstream archive observations match these filters. This does not establish absence."/>
  </section>;
}
