import {useEffect,useRef,useState,useSyncExternalStore,type FormEvent,type ReactNode} from 'react';
import compressed from '../lanes/k/usitc-reference.json.gz?url&inline';
import {parseRoute,routeHref} from './model';
import {referenceHref,parseReferenceRoute,normalizeCode,isReferenceRoute,columns,chapterLink,loadUsitcReference,selectReference,
  type UsitcReference,type ReferenceRow,type ReferenceEdition} from './usitc-reference';
import './trade-reference.css';
import {ApplicationShell,PageHeading} from './ApplicationShell';
import {TariffNavigation} from './market/TariffNavigation';

const subscribe=(cb:()=>void)=>{window.addEventListener('hashchange',cb);window.addEventListener('popstate',cb);return ()=>{window.removeEventListener('hashchange',cb);window.removeEventListener('popstate',cb);};};
const hash=()=>location.hash;
const backToTrade=(value:string)=>{
  const route=parseRoute(value);
  return route.page==='trade'?routeHref(route):'#/trade';
};
const keys=Object.keys(columns) as (keyof typeof columns)[];
const cell=(text:string|null)=>text??'Blank in source';
const archive='https://www.usitc.gov/harmonized_tariff_information/hts/archive/list';
let loading:Promise<UsitcReference>|undefined;
const load=()=>loading??=(loadUsitcReference(compressed).catch(error=>{loading=undefined;throw error;}));

export function TradeReferenceEntry({returnHref}:{returnHref:string}){
  return <section className="ledger trade-reference-entry" aria-labelledby="trade-reference-entry">
    <p className="kicker">SEPARATE U.S. SOURCE REFERENCE</p><h2 id="trade-reference-entry">Historical tariff schedule</h2>
    <p>Look up published USITC schedule text by edition and statistical code. This does not use the company filters or match any product or shipment.</p>
    <a href={referenceHref({edition:'',code:'',returnHref})}>Open historical USITC reference</a>
  </section>;
}

export function TradeReferenceSwitch({children}:{children:ReactNode}){
  const current=useSyncExternalStore(subscribe,hash);
  return isReferenceRoute(current)?<ReferencePage current={current}/>:children;
}

function ReferencePage({current}:{current:string}){
  const route=parseReferenceRoute(current);
  const returnHref=backToTrade(route.returnHref);
  const [data,setData]=useState<UsitcReference>();
  const [failure,setFailure]=useState(false);
  const [attempt,retry]=useState(0);
  const [edition,setEdition]=useState(route.edition);
  const [code,setCode]=useState(route.code);
  const [problem,setProblem]=useState('');
  const header=useRef<HTMLHeadingElement>(null);
  const finding=useRef<HTMLHeadingElement>(null);
  const focusPending=useRef(true);
  useEffect(()=>{document.title='Historical USITC reference · Pharm3r Trade Intelligence';header.current?.focus();},[]);
  useEffect(()=>{setEdition(route.edition);setCode(route.code);setProblem('');},[route.edition,route.code]);
  useEffect(()=>{
    let active=true;
    setFailure(false);
    load().then(d=>{if(active)setData(d);}).catch(()=>{if(active)setFailure(true);});
    return ()=>{active=false;};
  },[attempt]);
  const selected=data?.editions.find(e=>e.id===route.edition);
  const linkedRow=data&&selected?selectReference(data,selected.id,route.code):undefined;
  // A historical value must not remain visible while the user edits or submits a different lookup.
  const row=linkedRow&&!problem&&edition===route.edition&&normalizeCode(code)===linkedRow.digits?linkedRow:undefined;
  // Focus committed navigation or initial data load, not edits that happen to re-enter the last code.
  useEffect(()=>{focusPending.current=true;},[current]);
  useEffect(()=>{if(row&&focusPending.current){finding.current?.focus();focusPending.current=false;}},[current,row]);
  const formEdition=data?.editions.find(e=>e.id===edition);
  const submit=(event:FormEvent)=>{
    event.preventDefault();
    if(!formEdition){setProblem('Choose a historical edition.');return;}
    const exact=normalizeCode(code);
    if(!exact){setProblem('Enter an exact 10-digit statistical code, with or without periods.');return;}
    if(!data||!selectReference(data,formEdition.id,exact)){setProblem('That code is outside the selected edition’s reference scope.');return;}
    setProblem('');
    const target=referenceHref({edition:formEdition.id,code:exact,returnHref:route.returnHref?returnHref:''});
    if(target===current)finding.current?.focus();else location.hash=target;
  };
  return <ApplicationShell active="tariff-reference" sectionHref={page=>page==='trade'?returnHref:'#/'+page} contextTitle="Historical USITC reference" mainLabelledBy="usitc-title"><div className="trade-reference">
    <PageHeading kicker="U.S. SCHEDULE EVIDENCE · HISTORICAL SNAPSHOTS" title="Historical USITC reference" titleId="usitc-title" titleRef={header} focusable description="Read selected statistical codes and their published source text. Company search and country filters do not apply here."><a className="atlas-view-link" href={returnHref}>Back to Global trade</a></PageHeading>
    <TariffNavigation active="historical" currentHref={current}/>
    <section className="notice" aria-label="Important reference limits">
      <strong>Not current tariff advice or a product classification.</strong>
      <p>Dates identify source editions, not legal applicability to an entry. Nothing here assigns a code to a company, product, or shipment, calculates amounts due, or determines origin, preference eligibility, government-agency flags or Chapter 99 applicability.</p>
    </section>
    {!data&&!failure&&<p role="status">Checking the embedded historical reference…</p>}
    {failure&&<div role="alert" className="notice">The checked historical reference could not be opened. No schedule text is shown. <button onClick={()=>retry(attempt+1)}>Try again</button></div>}
    {data&&<>
      <p className="reference-coverage">Five historical editions · 94 statistical codes per edition · headings 3822, 9018 and 9027. Other codes and editions are outside this reference.</p>
      <form className="reference-filters filters" onSubmit={submit} noValidate aria-label="Separate reference filters">
        <label>Historical edition
          <select value={formEdition?edition:''} onChange={e=>{setEdition(e.target.value);setProblem('');}}>
            <option value="">Choose an edition</option>
            {data.editions.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}
          </select>
        </label>
        <label>Exact 10-digit HTSUS statistical code
          <input value={code} onChange={e=>{setCode(e.target.value);setProblem('');}} maxLength={32} list="usitc-codes" placeholder="3822.19.00.30"/>
          <datalist id="usitc-codes">{formEdition?.rows.map(r=><option key={r.digits} value={r.htsus}/>)}</datalist>
        </label>
        <button type="submit">Read source record</button>
      </form>
      {problem&&<p role="alert" className="notice">{problem}</p>}
      {!linkedRow&&!problem&&(route.edition||route.code)&&<p role="status" className="notice">No exact match for this reference link. Select a supported edition and code. No schedule text is shown.</p>}
      {row&&selected&&<ReferenceRecord db={data} edition={selected} row={row} headingRef={finding}/>}
      <footer><a href={archive} target="_blank" rel="noreferrer">Browse the official USITC historical archive (new tab)</a></footer>
    </>}
  </div></ApplicationShell>;
}

function ReferenceRecord({db,edition,row,headingRef}:{db:UsitcReference;edition:ReferenceEdition;row:ReferenceRow;headingRef:{current:HTMLHeadingElement|null}}){
  const child=row.pdf_statistical_row,parent=row.pdf_parent_rate_row;
  const doc=db.documents.find(d=>d.id===child.source_id)!;
  return <article className="ledger reference-record" aria-labelledby="reference-selection">
    <h2 id="reference-selection" ref={headingRef} tabIndex={-1}>{row.htsus} · {edition.title}</h2>
    <p>Source archive label: {edition.source_interval_start}{edition.source_interval_end?' to '+edition.source_interval_end:''}. This is not an effective-date finding for an entry.</p>
    <div className="reference-grid">
      <section aria-labelledby="pdf-child"><h3 id="pdf-child">Statistical child row in the PDF</h3>
        <dl><dt>Child code</dt><dd>{child.htsus}</dd><dt>Label excerpt</dt><dd>{row.description_excerpt||'No excerpt in this projection'}</dd>
          <dt>Unit excerpt</dt><dd>{row.unit_excerpt||'No unit excerpt in this projection'}</dd>
          <dt>PDF locator</dt><dd>Chapter {doc.chapter}, PDF page {child.page}, row y={child.row_y}</dd></dl>
        <p>No rate fields are presented as belonging to this PDF statistical child row.</p>
        <a href={chapterLink(doc,child.page)} target="_blank" rel="noreferrer">Open original PDF child page (new tab)</a>
      </section>
      <section aria-labelledby="pdf-parent"><h3 id="pdf-parent">Printed PDF parent schedule text</h3>
        <dl><dt>Parent code</dt><dd>{parent.htsus}</dd><dt>PDF locator</dt><dd>Chapter {doc.chapter}, PDF page {parent.page}, cell anchor y={parent.cell_locator.anchor_y}</dd>
          {keys.map(k=><div className="reference-cell" key={k}><dt>{columns[k]}</dt><dd>{cell(parent.published_columns[k])}</dd></div>)}</dl>
        <a href={chapterLink(doc,parent.page)} target="_blank" rel="noreferrer">Open original PDF parent page (new tab)</a>
      </section>
    </div>
    <section aria-labelledby="structured-schedule" className="reference-panel">
      <h3 id="structured-schedule">Dated structured source cells</h3>
      <p>These are the source rows’ own cells. A blank is not a zero, an exemption or permission to use the parent text as an applicable rate.</p>
      <div className="reference-grid">
        <section aria-labelledby="structured-child"><h4 id="structured-child">Structured child row</h4>
          <p>{row.structured_child_row.htsus} · JSON row index {row.structured_child_row.row_index} (zero-based)</p>
          <dl>{keys.map(k=><div className="reference-cell" key={k}><dt>{columns[k]}</dt><dd>{cell(row.structured_child_row.own_columns[k])}</dd></div>)}</dl>
        </section>
        <section aria-labelledby="structured-parent"><h4 id="structured-parent">Structured parent row</h4>
          {row.structured_parent_row?<><p>{row.structured_parent_row.htsus} · JSON row index {row.structured_parent_row.row_index} (zero-based)</p>
          <dl>{keys.map(k=><div className="reference-cell" key={k}><dt>{columns[k]}</dt><dd>{cell(row.structured_parent_row!.own_columns[k])}</dd></div>)}</dl>
          </>:<p>No separate parent row exists in this dated structured source for the selected code.</p>}
        </section>
      </div>
      <details><summary>How the PDF and structured columns were compared</summary>
        <dl>{keys.map(k=>{const c=row.structured_comparison_columns[k];return <div className="reference-cell" key={k}>
          <dt>{columns[k]}</dt><dd>{cell(c.text)} · {c.origin==='blank'?'blank child cell':c.origin+' source cell'} · {c.source_code}, JSON row index {c.row_index}</dd>
        </div>;})}</dl>
      </details>
      <a href={edition.structured_source.url} target="_blank" rel="noreferrer">Open original dated JSON (new tab)</a>
    </section>
    <section className="reference-panel" aria-labelledby="printed-endnotes"><h3 id="printed-endnotes">Printed endnote comparisons</h3>
      {row.print_annotations?.length?<ul className="reference-endnotes">{row.print_annotations.map(n=><li key={n.column}>
        <p><strong>{columns[n.column]} marker {n.pdf_note_marker}/</strong> · PDF page {n.pdf_note_page}</p>
        <dl><dt>Extracted PDF endnote</dt><dd>{n.printed_pdf_endnote_text}</dd><dt>Dated JSON endnote</dt><dd>{n.structured_endnote_text}</dd>
        <dt>JSON locator</dt><dd>{n.structured_source_code}, row index {n.structured_row_index}</dd></dl>
        <a href={chapterLink(doc,n.pdf_note_page)} target="_blank" rel="noreferrer">Open original PDF endnote page (new tab)</a>
      </li>)}</ul>:<p>No printed endnote comparison is recorded for these columns. This is not proof that no other legal notes apply.</p>}
      {row.print_annotations?.length&&<p>Endnotes are source text only. They do not determine whether a referenced provision applies to an entry.</p>}
    </section>
    <details className="reference-panel"><summary>Source file fingerprints</summary><dl>
      <dt>Chapter {doc.chapter} PDF SHA-256</dt><dd><code>{doc.sha256}</code></dd>
      <dt>Dated JSON SHA-256</dt><dd><code>{edition.structured_source.sha256}</code></dd>
    </dl></details>
  </article>;
}
