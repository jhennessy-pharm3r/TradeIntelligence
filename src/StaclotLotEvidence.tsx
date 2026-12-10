import info from '../lanes/j-i-staclot-protein-s-273074-reader/runtime.json';
import {routeHref,type Route} from './model';

const aliases=new Set([info.reference.fdaCatalogue,info.reference.europeAndColombiaTextCatalogue,info.reference.lot,info.unitedStates.recall,info.unitedStates.event,info.manufacturerNotice.reference,info.colombia.notice,'INVIMA '+info.colombia.notice,'STA STACLOT PROTEIN S']);
const labels={US:'United States',DK:'Denmark',NL:'Netherlands',CO:'Colombia'} as const;
const countries=Object.keys(labels) as (keyof typeof labels)[];
const time=(date:string)=><time dateTime={date}>{date}</time>;
const external=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label} (new tab)</a>;
const format=new Intl.NumberFormat('en-US');

export function StaclotLotEvidence({route}:{route:Route}){
 if(!['products','regulation'].includes(route.page)||route.record||(!countries.some(x=>x===route.jurisdiction)&&route.jurisdiction)||!aliases.has(route.q.trim().toUpperCase().replace(/\s+/g,' ')))return null;
 const scope=(code:string)=>!route.jurisdiction||route.jurisdiction===code;
 const us=info.unitedStates, m=info.manufacturerNotice, co=info.colombia;
 const [dk,nl]=m.hosts;
 return <section className="ledger" aria-labelledby="staclot-lot-title">
  <p className="kicker">HISTORICAL SAFETY EVIDENCE · NOT IN PUBLISHED COUNTS</p>
  <h2 id="staclot-lot-title" tabIndex={-1}>Staclot Protein S: lot {info.reference.lot}</h2>
  <p>These sources document the same lot. Each source has its own scope; the comparison does not establish shipments between countries.</p>
  <nav aria-label="Staclot lot source scope">{(route.jurisdiction?['']:countries).map(country=><span key={country}><a href={routeHref({...route,q:info.reference.lot,jurisdiction:country})}>{country?labels[country as keyof typeof labels]+' source only':'Compare all four source jurisdictions'}</a>{country?' · ':''}</span>)}</nav>
  {scope('US')&&<article className="catalogue-reader" aria-labelledby="staclot-us-title">
   <h3 id="staclot-us-title">U.S. FDA {us.recall}</h3>
   <p>FDA event {us.event} · {us.classification} · catalogue REF {info.reference.fdaCatalogue}. One FDA recall record, not two.</p>
   <dl><dt>Firm initiation</dt><dd>{time(us.initiated)}</dd><dt>FDA recall database Date Posted</dt><dd>{time(us.recallDatabasePosted)}</dd><dt>FDA enforcement report date</dt><dd>{time(us.enforcementReportDate)}</dd><dt>U.S. quantity in commerce</dt><dd>{format.format(us.quantityInCommerce)} units in total</dd></dl>
   <p>FDA lists {us.printedLocations} place codes, {us.uniqueStateOrTerritoryCodes} unique after removing one repeated code. It gives no per-place quantities.</p>
   {external(info.urls.fda,'Original FDA recall record')}
  </article>}
  {(scope('DK')||scope('NL'))&&<article className="catalogue-reader" aria-labelledby="staclot-eu-title">
   <h3 id="staclot-eu-title">Manufacturer notice {m.reference}</h3>
   <p>The letter is dated {time(m.letterDate)}. The title prints REF {info.reference.europeAndColombiaTextCatalogue}; the device-code field prints {info.reference.fdaCatalogue}. Denmark and the Netherlands posted the same notice reference. A posting does not show local quantities or delivery.</p>
   {scope('DK')&&<p>{external(info.urls.denmark,'Danish Medicines Agency')} · Case {dk.localCase} · posted {time(dk.posted)}</p>}
   {scope('NL')&&<p>{external(info.urls.netherlands,'Dutch health inspectorate')} · posted {time(nl.posted)}</p>}
  </article>}
  {scope('CO')&&<article className="catalogue-reader" aria-labelledby="staclot-co-title">
   <h3 id="staclot-co-title">Colombia INVIMA alert {co.notice}</h3>
   <p>Posted {time(co.posted)} · listed registrations {co.registrationNumbers.join(' and ')}. INVIMA says that {co.nonImportStatementsAsAttributedTo.join(' and ')} reported they had not imported the referenced product.</p>
   <p>That statement is limited to the two named firms. It does not establish that the product or lot never entered Colombia.</p>
   <p>{external(info.urls.colombia,'Original INVIMA alert')} · {external(info.urls.colombiaPdf+'#page='+co.nonImportStatementPdfPage,'Original notice, page '+co.nonImportStatementPdfPage)}</p>
  </article>}
 </section>;
}
