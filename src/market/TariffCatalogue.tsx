import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import snapshot from './tariff-reference-data.json';
import './tariff-catalogue.css';
import {PageHeading} from '../ApplicationShell';
import {TariffNavigation} from './TariffNavigation';
import {normalizeTariffSearch,parseTariffCatalogue,selectTariffCatalogue,tariffCatalogueHref,tariffSearchLimit,type TariffScope} from './tariff-catalogue-scope';

const detailLimit={
 invalid:'The link does not have one valid exact catalogue code and scope.',
 missing:'This exact code is not in the selected upstream catalogue.',
 duplicate:'More than one source row has this exact code; no single detail is shown.',
 outside:'This exact code is outside the selected search, chapter or page.',
} as const;

export function TariffCatalogue({hash}:{hash:string}){
 const [pending,setPending]=useState('');
 const view=useMemo(()=>parseTariffCatalogue(pending===window.location.hash?pending:hash),[hash,pending]);
 const {detail,page,pages,filtered,shown}=useMemo(()=>selectTariffCatalogue(snapshot.rows,view),[view]);
 const row=detail.kind==='exact'?detail.row:undefined;
 const [draft,setDraft]=useState(view.q);
 const search=normalizeTariffSearch(draft);
 const canSearch=search!==null&&(!view.invalidScope||search!=='');
 useEffect(()=>{setDraft(view.q);},[hash,view.q]);
 useEffect(()=>{if(pending===hash)setPending('');},[hash,pending]);
 const update=(next:TariffScope)=>{
  const href=tariffCatalogueHref(next);
  if(window.location.hash!==href){window.location.hash=href;setPending(href);}
 };
 const scope={q:view.q,chapter:view.chapter,page,code:null};
 const closeHref=tariffCatalogueHref(scope);
 const detailHeading=useRef<HTMLHeadingElement>(null);
 const listHeading=useRef<HTMLHeadingElement>(null);
 const openers=useRef(new Map<string,HTMLAnchorElement>());
 const prior=useRef<{scope:string;code:string|null}|null>(null);
 useLayoutEffect(()=>{
  const previous=prior.current;
  prior.current=detail.kind==='none'?null:{scope:closeHref,code:row?.code??null};
  if(detail.kind!=='none'){detailHeading.current?.focus();return;}
  if(previous?.scope===closeHref)(openers.current.get(previous.code??'')??listHeading.current)?.focus();
 },[detail.kind,closeHref,row?.code]);
 const cell=(v:string|null)=>v??'Blank in source';
 const exportCsv=()=>{if(view.invalidScope)return;const cell=(v:string|null)=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"';const out=['htsus,description,column_1_general,column_1_special,column_2,unit,source_edition,source_published,evidence_tier,upstream_commit',...filtered.map(({row:r})=>[r.code,r.description,r.general,r.special,r.column2,r.unit,snapshot.edition,snapshot.published,snapshot.tier,snapshot.upstreamCommit].map(cell).join(','))].join('\r\n')+'\r\n';const url=URL.createObjectURL(new Blob([out],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='pharm3r-tariff-reference.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <div className="tariff-catalogue">
  <PageHeading kicker="TRADE INTELLIGENCE · DATED U.S. REFERENCE" title="Tariff reference intelligence" description="Explore the selected pharmaceutical tariff catalogue from ImportDemo, without assigning a rate or classification to any FDA observation, manufacturer or commercial product."><a className="market-button" href="#/market">Global market intelligence ↗</a></PageHeading>
  <TariffNavigation active="catalogue" currentHref={hash}/>
  <div className="market-scope"><strong>Reviewed upstream reference · not independently replayed legal text</strong><span>{snapshot.edition}, published {snapshot.published}. Upstream scope: {snapshot.scope}. This is a dated snapshot, not a determination of current law or amounts payable.</span></div>
  <section className="market-kpis tariff-kpis" aria-label="Tariff catalogue metrics">{[['Annex I reference codes',snapshot.rows.length],['Chapter 29',snapshot.rows.filter(r=>r.chapter==='29').length],['Chapter 30',snapshot.rows.filter(r=>r.chapter==='30').length],['Matching reference codes',view.invalidScope?'Not assessed':filtered.length]].map(([l,n])=><div key={l}><span>{l}</span><strong>{n}</strong><small>Selected published snapshot</small></div>)}</section>
  <section className="market-panel" aria-labelledby="tariff-catalogue-search"><h2 id="tariff-catalogue-search" tabIndex={-1} ref={listHeading}>Search pharmaceutical HTSUS reference</h2>
  <form className="market-filters" role="search" aria-label="Tariff catalogue filters" onSubmit={e=>{e.preventDefault();if(canSearch)update({...scope,q:search,page:1});}}>
    <label>Code or description<input maxLength={tariffSearchLimit} value={draft} onChange={e=>setDraft(e.target.value)}/></label>
    <button className="market-button" type="submit" disabled={!canSearch}>Search catalogue</button>
    <label>Chapter<select disabled={view.invalidScope} value={view.chapter} onChange={e=>update({...scope,chapter:e.target.value as TariffScope['chapter'],page:1})}><option value="">All chapters</option><option value="29">29 · Organic chemicals</option><option value="30">30 · Pharmaceutical products</option></select></label>
    <button className="market-button" type="button" onClick={()=>{setDraft('');update({q:'',chapter:'',page:1,code:null});}}>Reset filters</button>
    <button className="market-button" type="button" disabled={view.invalidScope} onClick={exportCsv}>Export reference CSV</button>
  </form>
  {view.invalidScope&&<p role="alert">This catalogue link has conflicting or invalid filters. No rows are shown or available to download. Reset the filters or submit a new search.</p>}
  <div className="market-table-scroll"><table><thead><tr><th>Statistical code</th><th>Description as projected upstream</th><th>Column 1 general</th></tr></thead><tbody>{shown.map(({row:r,sourceIndex,selectable})=><tr key={sourceIndex}><td>{selectable?
    <a href={tariffCatalogueHref({...scope,code:r.code})} ref={el=>{if(el)openers.current.set(r.code,el);else openers.current.delete(r.code);}} aria-current={row===r?'true':undefined}>{r.code}</a>:r.code}</td><td>{r.description}</td><td>{cell(r.general)}</td></tr>)}</tbody></table></div>
  <div className="market-pager"><span role="status">{view.invalidScope?'Catalogue scope unavailable':filtered.length+' matching reference codes · Page '+page+' of '+pages}</span><button type="button" disabled={page<=1} onClick={()=>update({...scope,page:page-1})}>Previous</button><button type="button" disabled={page>=pages} onClick={()=>update({...scope,page:page+1})}>Next</button></div>
  {!view.invalidScope&&filtered.length===0&&<p>No reference codes match these filters in the selected snapshot.</p>}</section>
   {detail.kind!=='none'&&detail.kind!=='exact'&&<section className="market-panel" aria-labelledby="tariff-code-detail">{!view.invalidScope&&<a className="market-button" href={closeHref}>Close code detail</a>}<h2 id="tariff-code-detail" tabIndex={-1} ref={detailHeading}>Code detail unavailable</h2><p>{detailLimit[detail.kind]}</p></section>}
  {row&&<section className="market-panel" aria-labelledby="tariff-code-detail"><a className="market-button" href={closeHref}>Close code detail</a><h2 id="tariff-code-detail" tabIndex={-1} ref={detailHeading}>{row.code} · {row.description}</h2><dl><dt>Column 1 general</dt><dd>{cell(row.general)}</dd><dt>Column 1 special</dt><dd>{cell(row.special)}</dd><dt>Column 2</dt><dd>{cell(row.column2)}</dd><dt>Unit</dt><dd>{cell(row.unit)}</dd><dt>Reference edition</dt><dd>{snapshot.edition}</dd></dl><p>These are source schedule cells as reported in the upstream projection, not the effective rate for a shipment. A blank is not zero. Confirm the original chapter, notes, date and legal eligibility.</p><a href={snapshot.sources.usitc.url} target="_blank" rel="noreferrer">Original USITC edition JSON ↗</a></section>}
  <section className="market-panel"><h2>Section 232 research context</h2><p>Do not apply Chapter 99 measures from reported FDA origin alone. Country of customs origin, covered article, patent and other legal conditions, entry date, applicable exceptions and official notices require independent review. The original notices below are research sources, not an automatic screening result.</p><ul><li><a href={snapshot.sources.commerce.url} target="_blank" rel="noreferrer">Commerce amendment · September 23, 2026 ↗</a></li><li><a href={snapshot.sources.cbp.url} target="_blank" rel="noreferrer">CBP guidance referenced upstream ↗</a></li><li><a href={snapshot.sources.usitc.url} target="_blank" rel="noreferrer">USITC 2026 Revision 23 ↗</a></li><li><a href="#/tariff-reference">Independently checked historical diagnostic and equipment schedule reference ↗</a></li></ul><details><summary>Exact upstream provenance</summary><p><a href={'https://github.com/jhennessy-pharm3r/ImportDemo/blob/'+snapshot.upstreamCommit+'/'+snapshot.upstreamPath}>Pinned ImportDemo catalogue</a> · Git blob <code>{snapshot.upstreamBlob}</code></p>{Object.entries(snapshot.sources).map(([name,source])=><p key={name}>{name} · upstream-reported SHA-256 <code>{source.sha256}</code></p>)}</details></section>
 </div>;
}
