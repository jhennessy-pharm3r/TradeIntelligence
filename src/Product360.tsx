import {useMemo} from 'react';
import {buildProduct360,linkLabels,nodeLabels,selectProduct360} from './product-360';
import type {Release,Route} from './model';
import {useProductListingFocus} from './product-listing-focus';

export function Product360({release,route}:{release:Release;route:Route}){
  const graph=useMemo(()=>buildProduct360(release),[release]);
  const dossiers=selectProduct360(graph,route);
  const {panel,follow}=useProductListingFocus(route);
  if(route.page!=='products'||route.record)return null;
  if(!dossiers.length){
    if(route.q.trim())return <p className="product-analytics-note"><strong>Product 360:</strong> No exact dossier matches this search with the current filters. Check the identifier or change the filters. Matching source records may still appear below.</p>;
    return <p className="product-analytics-note"><strong>Product 360:</strong> Enter an exact catalogue REF, FDA application number, primary DI, registration identifier, listing reference token or FEI in the page search to follow its source records. Different identifiers are not assumed to represent the same product.</p>;
  }
  return <section ref={panel} className="ledger" aria-label="Product 360 source dossier">
    <p className="kicker">PRODUCT 360 · EXACT IDENTIFIER</p>
    <h3>Linked product evidence</h3>
    <p>Each dossier is one identified source grain. Relationships show exactly what was filed or documented; they do not establish SKU equivalence, current application ownership, manufacturing, shipments or regulatory applicability.</p>
    {dossiers.map(({node,related})=><article key={node.id} className="catalogue-reader" aria-label={nodeLabels[node.kind]+' '+node.identifier}>
      <h4>{nodeLabels[node.kind]} · {node.identifier}</h4><p>{node.label}</p>
      {node.asFiledParty&&<p>Reported party: {node.asFiledParty}</p>}
      {node.date&&<p>Source event date: <time dateTime={node.date}>{node.date}</time></p>}
      <p>{node.locator}</p>
      {node.kind==='catalogue-ref'?<p>{related.some(r=>r.relation==='ref-edition')
        ?'This is a reference dossier, not a source document. Open a reviewed catalogue edition below.'
        :'No reviewed catalogue edition is shown in this evidence scope. Use the linked source records below.'}</p>:
        node.href?<a href={node.href}>Open source record or register</a>:<p>{node.kind==='reported-ref'?'A separate catalogue record is not verified for this labeler-reported REF. Open a linked device record below to see the number as filed.':node.kind==='listing-ref'?'This reference token was written in the FDA listing label. Open its listing below; a manufacturer catalogue identity is not established.':'No exact source record is available in this dossier.'}</p>}
      {related.length?<ul>{related.map(({node:target,relation})=>{
        const opener=node.kind==='listing-ref'&&target.kind==='listing'&&relation==='listing-reported-ref'?node.id+':'+target.id:undefined;
        return <li key={relation+':'+target.id}><strong>{linkLabels[relation]}</strong> · {target.label} ({target.identifier}) · {target.href?<a href={target.href} data-product-listing-opener={opener} onClick={opener?event=>follow(event,opener):undefined}>Open {nodeLabels[target.kind]}</a>:<span>No separate source record verified</span>}<small> · {target.locator}</small></li>;
      })}</ul>:<p>No verified linked records in this scope. Unresolved does not mean absent or noncompliant.</p>}
      <p><strong>Current legal holder, commercial variant, full composition and product-specific trade/exposure:</strong> not established by identifier links alone.</p>
    </article>)}
  </section>;
}
