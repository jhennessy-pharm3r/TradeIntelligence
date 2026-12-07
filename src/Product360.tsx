import {useMemo,useState,type MouseEvent} from 'react';
import {buildProduct360,linkLabels,nodeLabels,selectProduct360,type Product360Graph} from './product-360';
import type {Release,Route} from './model';
import {useProductListingFocus} from './product-listing-focus';
import {useProductPreviewFocus} from './product-preview-focus';
import {useRelatedDossierFocus} from './product-related-dossier-focus';
import type {ProductObservation} from './product-analytics';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {portfolioIndex,productPortfolioHref,searchPortfolio,type PortfolioGroup} from './product-portfolio';
import {SubsequentCodeSource} from './SubsequentCodeSource';
import {dossierHref,relationshipMeaning} from './product-network';
import {hasInvestigationParameters,preserveInvestigationScope} from './stago-investigation-scope';
import './product-portfolio.css';

const pageSize=8;
type PreviewItem={record:ProductObservation;sourceHref:string};
function safePreviewLink(hash:string,route:Route,cohortId:string|undefined){
  if(!/^#\/?products(?:\?|$)/.test(hash)||route.record||hash.indexOf('?')!==hash.lastIndexOf('?')||hash.includes('#',1))return false;
  const seen=new Set<string>();
  try{
    for(const field of (hash.includes('?')?hash.slice(hash.indexOf('?')+1).split('&'):[])){
      const n=field.indexOf('=');
      if(n<1)return false;
      const key=decodeURIComponent(field.slice(0,n)),value=decodeURIComponent(field.slice(n+1).replace(/\+/g,' '));
      if(!/^(q|country|record|at-products-cohort|at-products-observation)$/i.test(key))continue;
      if(key!==key.toLowerCase()||seen.has(key)||/[\p{Cc}\p{Cf}]/u.test(value))return false;
      seen.add(key);
      if(key==='record'||key==='at-products-observation'||key==='at-products-cohort'&&value!==cohortId)return false;
      if(key==='country'&&!/^[A-Z]{2}$/.test(value)||key==='q'&&(!value.trim()||value.length>160))return false;
    }
  }catch{return false;}
  return true;
}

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

export function Product360({release,route,preview=[],cohortId,cohortTitle,registerTarget='findings',investigationGraph}:{release:Release;route:Route;preview?:readonly PreviewItem[];cohortId?:string;cohortTitle?:string;registerTarget?:string;investigationGraph?:Product360Graph}){
  const graph=useMemo(()=>investigationGraph??buildProduct360(release),[release,investigationGraph]);
  const dossiers=useMemo(()=>selectProduct360(graph,route),[graph,route.page,route.q,route.jurisdiction,route.record]);
  const browse=useMemo(()=>portfolioIndex(graph,route.jurisdiction),[graph,route.jurisdiction]);
  const [query,setQuery]=useState('');
  const results=useMemo(()=>searchPortfolio(browse,query),[browse,query]);
  const hash=useAnalyticalHash();
  const {panel,follow}=useProductListingFocus(route);
  const quick=useProductPreviewFocus(hash,route,!!dossiers.length);
  const followRelated=useRelatedDossierFocus(hash,route,!!dossiers.length,panel,quick.title);
  if(route.page!=='products'||route.record)return null;
  const search=!!route.q.trim();
  const reviewed=safePreviewLink(hash,route,cohortId)?preview:[];
  const front=!dossiers.length&&reviewed.length>0&&!search;
  const tree=<nav className="portfolio-tree" aria-labelledby="product-tree-title">
        <h3 id="product-tree-title">Browse the product tree</h3>
        <p>Records are grouped by what the source calls them. Names and parties are shown as filed, not as a company hierarchy.</p>
        <label className="portfolio-search">Find in product tree
          <input type="search" value={query} onChange={event=>setQuery(event.target.value)} maxLength={120} placeholder="Name, company or exact identifier"/>
        </label>
        {query&&<p className="portfolio-local-scope">This search narrows the tree only. Open a record to apply its exact identifier to this workspace.</p>}
        {results.length?results.map(group=><PortfolioBranch key={route.jurisdiction+':'+group.kind+':'+query}
          group={group} route={route} hash={hash} defaultOpen={!!query.trim()||group.entries.some(({node})=>node.identifier.toLowerCase()===route.q.trim().toLowerCase())}/>):
          <p role="status">No tree entries match this search and selection.</p>}
      </nav>;
  const dossierPanel=<div className="portfolio-dossier">
        {!dossiers.length? <section ref={quick.preview} className="portfolio-preview" aria-labelledby="portfolio-preview-title">
          <h3 id="portfolio-preview-title">{search?'No exact dossier in view':'Choose a record to investigate'}</h3>
          {search&&<p className="product-analytics-note">No exact dossier matches this search with the current filters. Check the identifier or open the register below.</p>}
          {reviewed.length>0?<><p>{cohortTitle} · {reviewed[0].record.cohort==='canonical'?'Published evidence':'Supporting observations'}. Each row is one reviewed source record, not one unique product.</p>
            <ul className="portfolio-preview-list">{reviewed.map(({record,sourceHref})=>{
              const dossier=record.cohort==='canonical'&&selectProduct360(graph,{...route,q:record.sourceIdentifier}).length>0;
              const base=productPortfolioHref(route,hash,record.sourceIdentifier);
              const next=hasInvestigationParameters(hash)?preserveInvestigationScope(hash,base)??hash:base;
              return <li key={record.id}><div><strong>{record.title}</strong><small>{record.sourceIdentifier}{record.identityContext?' · '+record.identityContext:''}</small></div>
                {dossier?<a href={next} data-product-preview-opener={record.id} onClick={e=>quick.follow(e,record.id)} aria-label={'View dossier for '+record.sourceIdentifier+(record.identityContext?' · '+record.identityContext:'')}>View dossier</a>
                  :<a href={sourceHref} aria-label={'Open evidence for '+record.sourceIdentifier}>View source</a>}</li>;
            })}</ul></>:
            !search&&<p>{investigationGraph?'Choose an exact record in the product tree, or review the matching findings below. No inferred product or material links are included.':'No reviewed rows can be previewed with these filters. This is not evidence of absence.'}</p>}
          {!search&&<p>Enter an exact catalogue REF, device identifier, or application number to open its dossier.</p>}
          <a href={'#'+registerTarget} onClick={event=>{
            const heading=document.getElementById(registerTarget);if(!heading)return;
            event.preventDefault();heading.focus();
          }}>Go to the full evidence register</a>
        </section>:<section ref={panel} className="portfolio-records" aria-label="Product 360 source dossier">
          <header className="portfolio-records-heading">
            <p className="kicker">PRODUCT 360 · EXACT IDENTIFIER</p>
            <h3 ref={quick.title} tabIndex={-1}>Linked product evidence</h3>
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
              const [meaning,limit]=relationshipMeaning[relation];
              const base=target.identifier.toLowerCase()!==node.identifier.toLowerCase()?dossierHref(target,route):null;
              // A malformed investigation must never broaden into an unscoped dossier.
              const relatedDossier=base?preserveInvestigationScope(hash,base):null;
              return <li key={relation+':'+target.id}>
                <strong>{linkLabels[relation]}</strong><span>{target.label} ({target.identifier})</span>
                <p className="portfolio-relation-meaning">{meaning}</p>
                <p className="portfolio-relation-limit"><strong>What this does not establish:</strong> {limit}</p>
                {relatedDossier&&<a href={relatedDossier} data-product-related-opener={node.id+'|'+relation+'|'+target.id}
                  onClick={event=>followRelated(event,node.id+'|'+relation+'|'+target.id)}
                  aria-label={'View related dossier: '+nodeLabels[target.kind]+' '+target.identifier}>View related dossier</a>}
                {target.href?<a href={target.href} data-product-listing-opener={opener}
                  onClick={opener?(event:MouseEvent<HTMLAnchorElement>)=>follow(event,opener):undefined}>Open {nodeLabels[target.kind]}</a>:<span>No separate source record verified</span>}
                {evidence&&<><small>{evidence.summary} Source: {evidence.locator}.</small><SubsequentCodeSource evidence={evidence}/></>}
                <small>{target.locator}</small>
              </li>;
            })}</ul>:<p>No verified linked records in this scope. Unresolved does not mean absent or noncompliant.</p>}
            <p className="portfolio-limit"><strong>Limits:</strong> These links do not establish the current legal holder, commercial variant, composition, trade or regulatory exposure.</p>
          </article>)}
        </section>}
      </div>;
  return <section className="product-portfolio" aria-labelledby="product-portfolio-title">
    <h2 id="product-portfolio-title" className="portfolio-sr-title">Product portfolio &amp; Product 360</h2>
    <div className={'portfolio-layout'+(front?' portfolio-layout-front':'')}>
      {front?<>{dossierPanel}{tree}</>:<>{tree}{dossierPanel}</>}
    </div>
  </section>;
}
