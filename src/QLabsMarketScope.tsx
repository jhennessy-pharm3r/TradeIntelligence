import {routeHref,type Route} from './model';
import {selectQLabsMarketScope} from './qlabs-market-source-scope';

export function QLabsMarketScope({route}:{route:Route}){
 const record=selectQLabsMarketScope(route);
 if(!record)return null;
 const {my,brochure,code}=record;
 return <section className="ledger" aria-labelledby="qlabs-market-scope">
  <p className="kicker">SUPPORTING EVIDENCE · DIFFERENT COUNTRY ROLES</p>
  <h2 id="qlabs-market-scope">qLabs FIB: registration and distribution sources</h2>
  <p>A matching printed code helps compare the sources. It does not establish the same authorization, manufacturer role, contract or shipment.</p>
  {my&&<article className="catalogue-reader" aria-labelledby="qlabs-my-scope">
   <h3 id="qlabs-my-scope">Malaysia · system registration {my.id}</h3>
   <p>The Malaysian register names {my.representative} as authorized representative. Printed registration period: <time dateTime={my.from}>{my.from}</time> to <time dateTime={my.through}>{my.through}</time>. This is not a live authorization check.</p>
   {my.rows.length?<ul>{my.rows.map(r=><li key={r.ref}>Row {r.row}: {r.item} · {r.ref}</li>)}</ul>:<p>{code} is not listed in this one system entry. The entry does not establish whether the item is registered elsewhere in Malaysia.</p>}
   <p><a href={my.source} target="_blank" rel="noreferrer">Original Malaysian system record</a></p>
  </article>}
  {brochure&&<article className="catalogue-reader" aria-labelledby="qlabs-anz-scope">
   <h3 id="qlabs-anz-scope">Australia and New Zealand · dated distributor brochure</h3>
   <p>The {brochure.dateLabel} brochure names {brochure.distributor} as distributor for both countries. It does not establish current distribution, sales, or the registration of any listed reference.</p>
   <ul>{brochure.rows.map(r=><li key={r.ref}>{r.item} · {r.ref}</li>)}</ul>
   <p><a href={brochure.source+'#page='+brochure.rolePage} target="_blank" rel="noreferrer">Brochure, distributor on page {brochure.rolePage}</a>
   {' · '}<a href={brochure.source+'#page='+brochure.cataloguePage} target="_blank" rel="noreferrer">Brochure, catalogue on page {brochure.cataloguePage}</a></p>
  </article>}
  <p>{route.jurisdiction==='MY'?
   <a href={routeHref({...route,q:code??'qLabs FIB',jurisdiction:'AU'})}>Compare the dated distributor brochure</a>:
   <a href={routeHref({...route,q:code??'qLabs FIB',jurisdiction:'MY'})}>Compare the Malaysian system record</a>}</p>
 </section>;
}
