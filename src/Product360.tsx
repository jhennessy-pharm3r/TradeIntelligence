import {useMemo,useState,type MouseEvent} from 'react';
import {buildProduct360,linkLabels,nodeLabels,selectProduct360,type Product360Graph} from './product-360';
import type {Release,Route} from './model';
import {useProductListingFocus} from './product-listing-focus';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {portfolioIndex,productPortfolioHref,searchPortfolio,type PortfolioGroup} from './product-portfolio';
import {hasInvestigationParameters,preserveInvestigationScope} from './stago-investigation-scope';
import {SubsequentCodeSource} from './SubsequentCodeSource';
import './product-portfolio.css';

const pageSize=8;

function PortfolioBranch({group,route,hash,defaultOpen}:{group:PortfolioGroup;route:Route;hash:string;defaultOpen:boolean}){
  const [limit,setLimit]=useState(pageSize);
  const entries=group.entries.slice(0,limit);
  const current=route.q.trim().toLowerCase();
  return <details className="portfolio-branch" open={defaultOpen||undefined}>
    <summary>{group.label}</summary>
    <ul>
      {entries.map(({node,editionLabels})=>{
        const base=productPortfolioHref(route,hash,node.identifier);
        const anchor=hasInvestigationParameters(hash)?preserveInvestigationScope(hash,base)??hash:base;
        return <li key={node.id}><a className="portfolio-leaf" href={anchor}
          aria-current={current===node.identifier.toLowerCase()?'location':undefined}>
          <strong>{node.identifier}</strong>
          <span>{editionLabels.length===1?editionLabels[0]:node.label}</span>
          {node.asFiledParty&&node.asFiledParty!==node.label&&<small>As filed: {node.asFiledParty}</small>}
        </a></li>;
      })}
    </ul>
    {entries.length<group.entries.length&&<button className="portfolio-more" type="button"
      onClick={()=>setLimit((n)=>n+pageSize)}>Show more {group.label.toLowerCase()}</button>}
  </details>;
}

export function Product360({release,route,investigationGraph}:{release:Release;route:Route;investigationGraph?:Product360Graph}){
  const graph=useMemo(()=>investigationGraph??buildProduct360(release),[release,investigationGraph]);
  const dossiers=useMemo(()=>selectProduct360(graph,route),[graph,route.page,route.q,route.jurisdiction,route.record]);
  const browse=useMemo(()=>portfolioIndex(graph,route.jurisdiction),[graph,route.jurisdiction]);
  const [query,setQuery]=useState('');
  const results=useMemo(()=>searchPortfolio(browse,query),[browse,query]);
  const hash=useAnalyticalHash();
  const {panel,follow}=useProductListingFocus(route);
  if(route.page!=='products'||route.record)return null;
  const search=!!route.q.trim();
  const openCatalogue=!search&&!query.trim();
  return <section className="product-portfolio" aria-labelledby="product-portfolio-title">
    <header className="portfolio-heading">
      <p className="kicker">PRODUCT EVIDENCE</p>
      <h2 id="product-portfolio-title">Product portfolio &amp; Product 360</h2>
      <p>Find a catalogue reference or a regulator’s record, then follow what is actually linked.</p>
    </header>
    <div className="portfolio-layout">
      <nav className="portfolio-tree" aria-labelledby="product-tree-title">
        <h3 id="product-tree-title">Browse the product tree</h3>
        <p>Records are grouped by what the source calls them. Names and parties are shown as filed, not as a company hierarchy.</p>
        <label className="portfolio-search">Find in product tree
          <input type="search" value={query} onChange={event=>setQuery(event.target.value)} maxLength={120} placeholder="Name, company or exact identifier"/>
        </label>
        {query&&<p className="portfolio-local-scope">This search narrows the tree only. Open a record to apply its exact identifier to this workspace.</p>}
        {results.length?results.map(group=><PortfolioBranch key={route.jurisdiction+':'+group.kind+':'+query}
          group={group} route={route} hash={hash} defaultOpen={!!query.trim()||(openCatalogue&&group.kind==='catalogue-ref')||group.entries.some(({node})=>node.identifier.toLowerCase()===route.q.trim().toLowerCase())}/>):
          <p role="status">No tree entries match this search and selection.</p>}
      </nav>
      <div className="portfolio-dossier">
        {!dossiers.length? <div className="portfolio-empty">
          <p className="kicker">THE EVIDENCE BEHIND THE RECORD</p>
          <h3>{search?'No exact dossier in view':'Choose a record to investigate'}</h3>
          {search?<p className="product-analytics-note"><strong>Product 360:</strong> No exact dossier matches this search with the current filters. Check the identifier or change the filters. Matching source records may still appear below.</p>:
            <p className="product-analytics-note"><strong>Product 360:</strong> Enter an exact catalogue REF, FDA application number, primary DI, registration identifier, listing reference token or FEI in the page search to follow its source records. Different identifiers are not assumed to represent the same product.</p>}
          <p>{investigationGraph?'Only exact documented joins are shown below. Source-reader links open the record in its own view; Back returns to this selection.':'The evidence table below lists the reviewed source records in the current workspace, even when no exact dossier can be opened.'}</p>
        </div>:<section ref={panel} className="portfolio-records" aria-label="Product 360 source dossier">
          <header className="portfolio-records-heading">
            <p className="kicker">PRODUCT 360 · EXACT IDENTIFIER</p>
            <h3>Linked product evidence</h3>
            <p>Each card describes a single source record or reference. Names and numbers that look alike are not assumed to be the same product.</p>
          </header>
          {dossiers.map(({node,related})=><article key={node.id} className="portfolio-record" aria-label={nodeLabels[node.kind]+' '+node.identifier}>
            <p className="portfolio-record-kind">{nodeLabels[node.kind]}</p>
            <h4>{node.identifier}</h4><p className="portfolio-record-title">{node.label}</p>
            <dl className="portfolio-record-facts">
              {node.asFiledParty&&<><dt>Reported party</dt><dd>{node.asFiledParty}</dd></>}
              {node.date&&<><dt>Source event date</dt><dd><time dateTime={node.date}>{node.date}</time></dd></>}
              <dt>Source locator</dt><dd>{node.locator}</dd>
            </dl>
            {node.kind==='catalogue-ref'?<p>{related.some(r=>r.relation==='ref-edition')
              ?'This is a reference dossier, not a source document. Open a reviewed catalogue edition below.'
              :'No reviewed catalogue edition is shown in this evidence scope. Use the linked source records below.'}</p>:
              node.href?<a className="portfolio-source" href={node.href}>Open source record or register</a>:<p>{node.kind==='reported-ref'?'A separate catalogue record is not verified for this labeler-reported REF. Open a linked device record below to see the number as filed.':node.kind==='listing-ref'?'This reference token was written in the FDA listing label. Open its listing below; a manufacturer catalogue identity is not established.':'No exact source record is available in this dossier.'}</p>}
            {related.length?<ul className="portfolio-connections">{related.map(({node:target,relation,evidence})=>{
              const opener=node.kind==='listing-ref'&&target.kind==='listing'&&relation==='listing-reported-ref'?node.id+':'+target.id:undefined;
              return <li key={relation+':'+target.id}>
                <strong>{linkLabels[relation]}</strong><span>{target.label} ({target.identifier})</span>
                {target.href?<a href={target.href} data-product-listing-opener={opener}
                  onClick={opener?(event:MouseEvent<HTMLAnchorElement>)=>follow(event,opener):undefined}>Open {nodeLabels[target.kind]}</a>:<span>No separate source record verified</span>}
                {evidence&&<><small>{evidence.summary} Source: {evidence.locator}.</small><SubsequentCodeSource evidence={evidence}/></>}
                <small>{target.locator}</small>
              </li>;
            })}</ul>:<p>No verified linked records in this scope. Unresolved does not mean absent or noncompliant.</p>}
            <p className="portfolio-limit"><strong>Limits:</strong> These links do not establish the current legal holder, commercial variant, composition, trade or regulatory exposure.</p>
          </article>)}
        </section>}
      </div>
    </div>
  </section>;
}
