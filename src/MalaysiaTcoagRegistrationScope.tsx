import {routeHref,type Route} from './model';
import {selectMalaysiaTcoagScope} from './my-tcoag-registration-scope';

const historic='https://mdar.mda.gov.my/frontend/web?id=10064&r=carian%2Freport';
const family='https://mdar.mda.gov.my/frontend/web?id=112420&r=carian%2Fview';

export function MalaysiaTcoagRegistrationScope({route}:{route:Route}){
 const match=selectMalaysiaTcoagScope(route);
 if(!match)return null;
 const {system,family:entry,code}=match;
 return <section className="ledger" aria-labelledby="my-tcoag-registration-scope">
  <p className="kicker">MALAYSIA · ONE SYSTEM AND A SEPARATE FAMILY</p>
  <h2 id="my-tcoag-registration-scope">Tcoag registration scope in Malaysia</h2>
  <p>These dated records show what each entry lists. They do not establish a transfer between representatives, shipment, U.S. distribution, or coverage outside the printed registration periods.</p>
  <div className="catalogue-reader">
  {system&&<article aria-labelledby="my-tcoag-historic">
   <h3 id="my-tcoag-historic">Historical DT100 system · {system.id}</h3>
   <p>One system entry. Authorized representative: {system.representative}. The register lists {system.validFromAsPrinted} to {system.validToAsPrinted}. The report date {system.reportDateAsPrinted} is not a new term.</p>
   <details><summary>Identifiers and original source for the DT100 system</summary>
    <ul>{system.matches.map(x=><li key={x.code}>{x.code} · {x.historicLabel} · <a href={historic+'#page='+x.historicPage} rel="noreferrer" target="_blank" >Page {x.historicPage}, row {x.historicRow}</a> · <a href={routeHref({...route,page:'products',q:x.usPrimaryDi,jurisdiction:'US',record:''})}>Compare U.S. label for {x.code}</a></li>)}</ul>
    <p>Matching printed codes do not make each item a separate Malaysian registration or fill the U.S. Catalog Number field.</p>
    <a href={historic+'#page=1'} rel="noreferrer" target="_blank">Original system registration</a>
   </details>
  </article>}
  {entry&&<article aria-labelledby="my-tcoag-family">
   <h3 id="my-tcoag-family">Separate aPTT S family · {entry.id}</h3>
   <p>Authorized representative: {entry.representative}. Listed period: {entry.validFromAsPrinted} to {entry.validToAsPrinted}.</p>
   {entry.variants.length?<ul>{entry.variants.map(x=><li key={x.code}>{x.label} · {x.code}</li>)}</ul>:<p>{code} is not listed in this family entry. The listing does not establish equivalence to the historical 3 mL T1202.</p>}
   <a href={family} rel="noreferrer" target="_blank">Original family registration</a>
  </article>}
  </div>
 </section>;
}
