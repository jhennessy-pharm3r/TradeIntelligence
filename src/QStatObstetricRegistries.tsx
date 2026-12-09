import {routeHref,type Route} from './model';
import {selectQStatObstetricRegistries} from './qstat-obstetric-registries';

const types:Record<string,string>={pilot:'Pilot study','reference-range':'Reference range study',performance:'Performance study'};
const compact=new Intl.DateTimeFormat('en-US',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

export function QStatObstetricRegistries({route}:{route:Route}){
 const rows=selectQStatObstetricRegistries(route);
 if(!rows.length)return null;
 const decision=routeHref({...route,q:'K251404',jurisdiction:'US',record:''});
 return <section className="ledger" aria-labelledby="qstat-obstetric-registry">
   <p className="kicker">UNITED STATES · REGISTERED RESEARCH</p>
   <h2 id="qstat-obstetric-registry">QStat obstetric research registrations</h2>
   <p>These are separate sponsor registrations, not the site list for the FDA review. The registry does not give enrollment by site or confirm a purchase, shipment, installation or routine use. Do not add the enrollment figures.</p>
   <p><a href={decision}>See the separate FDA decision K251404</a>. This does not establish that the FDA used any of these registered studies.</p>
   <div className="catalogue-reader">{rows.map(row=><article key={row.key} aria-labelledby={'qstat-'+row.key}>
     <h3 id={'qstat-'+row.key}>{types[row.kind]} · {row.key}</h3>
     <p>HemoSonics LLC protocol {row.protocol}. The registry reports actual enrollment of <strong>{row.registeredActualEnrollment}</strong> and completion on <time dateTime={row.completedAsReported}>{compact.format(new Date(row.completedAsReported+'T00:00:00Z'))}</time>. No results were posted in the checked registry record.</p>
     <details><summary>Listed locations and source: {row.key}</summary>
       <ul>{row.listedLocations.map(loc=><li key={[loc.facility,loc.city,loc.state].join(':')}>{loc.facility}, {loc.city}, {loc.state}</li>)}</ul>
       <a href={'https://clinicaltrials.gov/study/'+row.key} rel="noreferrer" target="_blank">Original registry record {row.key}</a>
     </details>
   </article>)}</div>
 </section>;
}
