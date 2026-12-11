import type {Route} from './model';
import {neoJuly2018 as data,neoUsEvent,selectNeoJuly2018} from './neoplastine-july-2018-scope';
const title='neoplastine-july-2018-title';
const ext=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label}</a>;
const DateField=({value}:{value:string})=><time dateTime={value}>{value}</time>;

export function NeoplastineJuly2018Evidence({route,href}:{route:Route;href:(arg:Route)=>string}){
 const s=selectNeoJuly2018(route);
 if(!s)return null;
 const {canada,us,hosts,pins,manufacturerNotice:w}=data;
 const ci=neoUsEvent.recordsByRef["00666"];
 const jump=(query:string, country:string,key:string,label:string)=><a href={href({...route,q:query,jurisdiction:country})} data-finding-opener={key} data-finding-destination={title}>{label}</a>;
 return <section className="ledger" aria-labelledby={title}>
  <p className="kicker">HISTORICAL RECALL · SOURCE COMPARISON</p>
  <h2 id={title} tabIndex={-1}>{s.usCi?'Néoplastine: July 2018 notices':'Néoplastine CI Plus, REF 00667: July 2018 notices'}</h2>
  <p>Canada, the U.S. and the worldwide manufacturer notice report different sets of records. The dates, lots and quantities below belong to their own sources.</p>
  <div className="catalogue-reader">
  {s.canada&&<article aria-labelledby="neo-july-ca">
    <h3 id="neo-july-ca">Canada · {canada.notice}</h3>
    <p>One Type {canada.type} notice, started <DateField value={canada.started}/>, posted <DateField value={canada.posted}/>.</p>
    <p>{canada.headingRowsWithSameRef} headings repeat REF {canada.ref}. The reason names lot <strong>{canada.narrativeLot}</strong>, but the other lots and Canadian quantity are not specified.</p>
    <p>{ext(pins.ca.url,'Original Health Canada notice')} · {jump(w.ref,'','neo:ca-world','Compare the worldwide appendix')}</p>
  </article>}
  {s.us&&<article aria-labelledby="neo-july-us">
    <h3 id="neo-july-us">U.S. FDA · {us.record}</h3>
    <p>Event {us.event}, REF {us.ref}, device identifier {us.udiDi}. Firm initiation <DateField value={us.firmInitiated}/>; FDA record created <DateField value={us.recordCreated}/>.</p>
    <p>The FDA records {us.usListedLotCount} lots and {us.recordQuantityInCommerceKits.toLocaleString('en-US')} kits in commerce for this record only. Lot {us.canadianNarrativeLotNotListed}, named in Canada, is not listed in this U.S. product record.</p>
    <details><summary>Compare {us.exactLotAndExpiryMatches} exact worldwide lot and expiry pairs</summary>
     <p>{us.exactLots.join(', ')}. FDA {us.qualifiedLotHeld[0]} and the appendix’s {us.qualifiedLotHeld[1]} have the same expiry but are not counted as an exact match.</p>
    </details>
    <p>FDA event index posting: <DateField value={neoUsEvent.recordsByRef["00667"].eventIndexPostingDate}/>; enforcement report: <DateField value={neoUsEvent.recordsByRef["00667"].openFdaEnforcementReportDate}/>.</p>
    <p>{ext(pins['us-plus'].url,'Original FDA product record')} · {jump(canada.notice,'CA','neo:us-ca','Open the separate Canadian notice')}{!s.usCi&&<> · {jump(ci.record,'US','neo:us-plus-ci','Open the separate U.S. REF 00666 record')}</>}</p>
  </article>}
  {s.usCi&&<article aria-labelledby="neo-july-us-ci">
    <h3 id="neo-july-us-ci">U.S. FDA · {ci.record} · REF {ci.reference}</h3>
    <p>One product in FDA event {neoUsEvent.event}, device identifier {ci.di}. Its {ci.quantityInCommerceKits} kits in commerce belong to this product record only.</p>
    <p>Both listed lots ({Object.keys(ci.lots).join(' and ')}) match the worldwide appendix with their expiry dates. Health Canada’s reviewed notice does not list REF {ci.reference}.</p>
    <p>FDA event index posting: <DateField value={ci.eventIndexPostingDate}/>; enforcement report: <DateField value={ci.openFdaEnforcementReportDate}/>.</p>
    <p>{ext(neoUsEvent.pins.event.url,'Original FDA event index')} · {ext(neoUsEvent.pins['openfda-ci'].url,'FDA enforcement record for this reference')}{!s.us&&<> · {jump(us.record,'US','neo:us-ci-plus','Open the separate U.S. REF 00667 record')}</>}</p>
  </article>}
  {s.worldwide&&<article aria-labelledby="neo-july-world">
    <h3 id="neo-july-world">Worldwide manufacturer appendix · {w.ref}</h3>
    <p>The manufacturer’s template gives no exact day. The appendix lists {w.worldwideCounts['00667']} lots for REF 00667 and {w.worldwideCounts['00666']} for separate REF 00666. These are worldwide counts, not counts for either host market.</p>
    {s.denmark&&<p>Denmark posted case {hosts.denmark.authorityCase} on <DateField value={hosts.denmark.posted}/>. {ext(pins['dk-index'].url,'Danish regulator index')} · {ext(pins.dk.url+'#page=2','Danish-hosted worldwide appendix, page 2')}</p>}
    {s.singapore&&<p>Singapore’s index dates entry {hosts.singapore.authorityCase} to <DateField value={hosts.singapore.indexDate}/>. It lists a local contact, not an importer of record. {ext(pins['sg-index'].url,'Singapore regulator index')} · {ext(pins.sg.url+'#page=2','Singapore-hosted worldwide appendix, page 2')}</p>}
    <p>{jump(us.record,'US','neo:world-us','Open the narrower U.S. FDA record')}.</p>
  </article>}
  </div>
  <p>These records do not establish a shipment between countries, local lot quantities, or current availability.</p>
 </section>;
}
