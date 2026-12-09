import {routeHref,type Route} from './model';
import {destinyNameOverlap as data,destinyFdaReview,selectDestinyNames} from './destiny-max-name-overlap';

export function DestinyMaxNameOverlap({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
 const rows=selectDestinyNames(route);
 if(!rows)return null;
 return <section className="ledger" aria-labelledby="destiny-max-name-overlaps">
  <p className="kicker">SUPPORTING SOURCE COMPARISON · NAMES ONLY</p>
  <h2 id="destiny-max-name-overlaps">Destiny Max: reagent names in Brazil and the U.S. instrument review</h2>
  <p>The FDA decision {data.exactDecision}, dated <time dateTime={data.decision}>{data.decision}</time>, concerns the {data.exactDevice}. The FDA review describes named reagents used in the instrument assessment; it does not grant those reagents an individual clearance.</p>
  <p>The same names appear in the separate Brazilian holder snapshot. A name match does not establish the same REF, UDI, formulation, pack, company role, current authorization or a shipment.</p>
  <ul>{rows.map(r=><li key={r.brId}><strong>{r.brName}</strong> · Anvisa {r.brId} · <a href={destinyFdaReview+'#page='+r.page} target="_blank" rel="noreferrer">FDA review, page {r.page} (new tab)</a>
    {!(route.jurisdiction==='BR'&&route.page==='products'&&route.q===r.brId)&&<> · <a href={href({...route,page:'products',q:r.brId,jurisdiction:'BR'})}>Open Brazil record {r.brId}</a></>}
  </li>)}</ul>
  <p>Keep PT Excel separate from PT Excel S, and aPTT HS separate from aPTT S. Destiny Plus is a different instrument decision.</p>
 </section>;
}
