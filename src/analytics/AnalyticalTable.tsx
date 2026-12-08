import {useEffect,useId,useMemo,useState,useSyncExternalStore} from 'react';
import {analyticalCsv,analyticalExport,analyticalFacets,analyticalSelection,analysisViewHref,carryAnalysisParams,
  defaultColumns,pageSizes,parseAnalysisView,valueLabel,type AnalyticalColumn,type AnalyticalFacet,type AnalyticalRow,
  type AnalyticalScope,type AnalyticalView} from './analytical-table';
import './analytical-table.css';

export type {AnalyticalColumn,AnalyticalFacet,AnalyticalRow,AnalyticalScope,AnalyticalValue,AnalyticalView} from './analytical-table';
export {carryAnalysisParams} from './analytical-table';

const subscribe=(listener:()=>void)=>{
  window.addEventListener('hashchange',listener);
  return ()=>window.removeEventListener('hashchange',listener);
};
const getHash=()=>window.location.hash;
export const useAnalyticalHash=()=>useSyncExternalStore(subscribe,getHash,()=>'');

type Props = {
  id:string; title:string; rows:readonly AnalyticalRow[]; columns:readonly AnalyticalColumn[];
  facets?:readonly AnalyticalFacet[]; scope:AnalyticalScope;
  empty?:string;
  wideMobileSort?:boolean;
  exportHash?:string;
};
const noFacets:readonly AnalyticalFacet[]=[];
const scopeLabels={canonical:'Published evidence',supporting:'Supporting observations',candidate:'Unverified candidates',context:'Context only'};

function download(filename:string,bytes:string,type:string){
  const url=URL.createObjectURL(new Blob([bytes],{type}));
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),15_000);
}

export function AnalyticalTable({id,title,rows,columns,scope,facets=noFacets,empty,wideMobileSort,exportHash}:Props){
  const uid=useId();
  const observedHash=useAnalyticalHash();
  const [pendingHash,setPendingHash]=useState('');
  // A checkbox, select or sort state must reflect the synchronous user event
  // before the browser dispatches hashchange; native Back still owns old URLs.
  const hash=pendingHash&&pendingHash===getHash()?pendingHash:observedHash;
  useEffect(()=>{if(pendingHash===observedHash)setPendingHash('');},[observedHash,pendingHash]);
  const available=useMemo(()=>analyticalFacets(rows,facets),[rows,facets]);
  // An unsubmitted search draft does not change the committed table view.
  const view=useMemo(()=>parseAnalysisView(hash,id,columns,available),[hash,id,columns,available]);
  const selection=useMemo(()=>analyticalSelection(rows,columns,view),[rows,columns,view]);
  const shown=columns.filter(c=>view.visible.includes(c.key));
  const [draft,setDraft]=useState(view.search);
  useEffect(()=>setDraft(view.search),[view.search]);
  const patch=(update:Partial<AnalyticalView>)=>{
    const current=window.location.hash;
    const prior=parseAnalysisView(current,id,columns,available);
    const next=analysisViewHref(current,id,{...prior,...update},columns);
    if(next===current)return;
    if(exportHash!==undefined){
      // Published Evidence tables share the app's committed hash. Change
      // the history entry and notify every reader in the same input event,
      // before an immediately selected row can see a stale parent scope.
      const oldURL=location.href;
      try{
        history.pushState(null,'',next);
      }catch{
        window.location.hash=next;setPendingHash(next);
        return;
      }
      window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
      return;
    }
    window.location.hash=next;
    setPendingHash(next);
  };
  const toggleSort=(key:string)=>{
    const old=view.sort;
    patch({sort:old?.key===key?(old.direction==='asc'?{key,direction:'desc'}:null):{key,direction:'asc'},page:1});
  };
  const reset=()=>patch({search:'',filters:{},sort:null,page:1,pageSize:25,visible:defaultColumns(columns)});
  const exportRows=(format:'csv'|'json')=>{
    // Evidence's page-wide selection must not export a stale table while a new hash is settling.
    if(exportHash!==undefined&&(exportHash!==getHash()||hash!==getHash()))return;
    const data=analyticalExport(id,scope,view,shown,selection.filtered);
    const filename=id+'-'+scope.cohort+'-'+scope.releaseId+'.'+format;
    download(filename,format==='csv'?analyticalCsv(data):JSON.stringify(data,null,2)+'\n',
      format==='csv'?'text/csv;charset=utf-8':'application/json;charset=utf-8');
  };
  const active=view.search!==''||!!view.sort||Object.keys(view.filters).length>0||view.pageSize!==25||
    view.visible.join(',')!==defaultColumns(columns).join(',');
  return <section className="analytical-register" aria-labelledby={uid+'-title'}>
    <header className="analytical-heading">
      <div><p className="analytical-badge">{scopeLabels[scope.cohort]}</p>
      <h3 id={uid+'-title'}>{title}</h3>
      <p className="analytical-scope">{scope.grain}. {scope.limit}</p></div>
      <output className="analytical-count" aria-live="polite" aria-atomic="true"><strong>{selection.filtered.length}</strong> of {rows.length} rows match</output>
    </header>
    <div className="analytical-toolbar" aria-label="Table controls">
      <form className="analytical-search" aria-label={title+' table search'} onSubmit={e=>{
        e.preventDefault();patch({search:draft,page:1});
      }}>
        <label htmlFor={uid+'-search'}>Search this table</label>
        <div><input id={uid+'-search'} value={draft} onChange={e=>setDraft(e.currentTarget.value)} maxLength={160} />
        <button type="submit">Search table</button></div>
      </form>
      {available.map(f=>f.options.length>1&&<label key={f.key}>
        {f.label}<select value={view.filters[f.key]??''} onChange={e=>{
          const filters={...view.filters};const value=e.currentTarget.value;
          if(value)filters[f.key]=value;else delete filters[f.key];
          patch({filters,page:1});
        }}>
          <option value="">All</option>{f.options.map(o=><option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </label>)}
      <label className={wideMobileSort?"analytical-sort-control analytical-sort-wide-mobile":"analytical-sort-control"}>Sort by
        <select value={view.sort?view.sort.key+':'+view.sort.direction:''} onChange={e=>{
          const value=e.currentTarget.value;const [key,direction]=value.split(':');
          patch({sort:key?{key,direction:direction==='desc'?'desc':'asc'}:null,page:1});
        }}>
          <option value="">Source order</option>{columns.flatMap(c=>[
            <option key={c.key+'-asc'} value={c.key+':asc'}>{c.sortOptionLabel??c.label} ↑</option>,
            <option key={c.key+'-desc'} value={c.key+':desc'}>{c.sortOptionLabel??c.label} ↓</option>,
          ])}
        </select>
      </label>
      <details className="analytical-columns">
        <summary>Columns</summary>
        <fieldset><legend>Choose visible columns</legend>
          {columns.filter(c=>!c.primary).map(c=><label key={c.key}><input type="checkbox" checked={view.visible.includes(c.key)}
            onChange={e=>{
              const selected=new Set(view.visible);
              if(e.currentTarget.checked)selected.add(c.key);else selected.delete(c.key);
              patch({visible:columns.filter(x=>x.primary||selected.has(x.key)).map(x=>x.key)});
            }}/>{c.label}</label>)}
        </fieldset>
      </details>
    </div>
    {active&&<div className="analytical-context" aria-label="Active table options">
      {view.search&&<button type="button" onClick={()=>patch({search:'',page:1})}>Clear table search: {view.search}</button>}
      {available.flatMap(f=>f.options.filter(o=>view.filters[f.key]===o.key).map(o=>
        <button type="button" key={f.key} onClick={()=>{
          const filters={...view.filters};delete filters[f.key];patch({filters,page:1});
        }}>Clear {f.label}: {o.label}</button>))}
      <button type="button" onClick={reset}>Reset table options</button>
    </div>}
    {selection.items.length?<div className="analytical-scroll">
      <table role="table" aria-labelledby={uid+'-title'}>
        <thead role="rowgroup"><tr role="row">{shown.map(c=><th role="columnheader" key={c.key} scope="col"
          aria-sort={view.sort?.key===c.key?(view.sort.direction==='asc'?'ascending':'descending'):undefined}>
          <button type="button" onClick={()=>toggleSort(c.key)}>{c.label}<span aria-hidden="true">{view.sort?.key===c.key?(view.sort.direction==='asc'?' ↑':' ↓'):' ↕'}</span></button>
        </th>)}</tr></thead>
        <tbody role="rowgroup">{selection.items.map(row=><tr role="row" key={row.id} data-analytical-row={row.id}>
          {shown.map((c,i)=>{
            const displayed = valueLabel(Object.hasOwn(row.cells,c.key)?row.cells[c.key]??null:null);
            const content=<><span className="analytical-field-label">{c.label}</span>
              {i===0&&row.detail?<a href={carryAnalysisParams(row.detail.href,hash,id)}
                aria-label={row.detail.label} data-finding-opener={row.detail.openerKey}>{displayed}</a>:<span>{displayed}</span>}</>;
            const fixedFei=(c.key==='fei'||c.key==='manufacturerFei')&&/^\d{10}$/.test(displayed);
            return i===0?<th role="rowheader" scope="row" key={c.key}>{content}</th>:<td role="cell" key={c.key} className={fixedFei?'analytical-fixed-fei':undefined}>{content}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>:<p className="analytical-empty">{empty??'No rows in this evidence view match the current filters. That does not establish absence.'}</p>}
    <footer className="analytical-footer">
      <div className="analytical-page" aria-label="Pagination">
        <label>Rows per page<select value={view.pageSize} onChange={e=>patch({pageSize:Number(e.currentTarget.value) as AnalyticalView['pageSize'],page:1})}>
          {pageSizes.map(n=><option key={n} value={n}>{n}</option>)}
        </select></label>
        <button type="button" onClick={()=>patch({page:selection.page-1})} disabled={selection.page===1}>Previous page</button>
        <span>Page {selection.page} of {selection.pages}</span>
        <button type="button" onClick={()=>patch({page:selection.page+1})} disabled={selection.page===selection.pages}>Next page</button>
      </div>
      <div className="analytical-exports" aria-label="Table export">
        <button type="button" disabled={!selection.filtered.length} onClick={()=>exportRows('csv')}>Export table CSV</button>
        <button type="button" disabled={!selection.filtered.length} onClick={()=>exportRows('json')}>Export table JSON</button>
        <small>All matching rows and visible columns; not just this page. Raw search text is excluded.</small>
      </div>
    </footer>
  </section>;
}
