import {routeHref,type Route} from './model';
import {selectTcoagFilingComparison} from './tcoag-filing-comparison';

export function TcoagFilingComparison({route,href=routeHref}:{route:Route;href?:(target:Route)=>string}){
  const view=selectTcoagFilingComparison(route);
  if(!view)return null;
  return <section className="ledger" aria-labelledby="tcoag-filing-comparison">
    <p className="kicker">SUPPORTING PRODUCT EVIDENCE</p>
    <h2 id="tcoag-filing-comparison">{view.label}: compare regulator records</h2>
    <p>Related product names are a way to find these source records. No shared identifier proves they are the same exact model across countries. The holder, labeler, original applicant and listed establishment have different roles.</p>
    <p>{view.choices.map(c=><span key={c.country}><a href={href({...route,q:c.query,jurisdiction:c.country,record:''})}>{c.label}</a>{' · '}</span>)}<a href={href({...route,q:view.label,jurisdiction:'',record:''})}>Compare reviewed jurisdictions</a></p>
    {view.br&&<article aria-labelledby="tcoag-br-record">
      <h3 id="tcoag-br-record">Brazil · Anvisa registration {view.br.registrationNumberAsShown}</h3>
      <p>{view.br.commercialLabelAsShown}. The register names {view.br.registrationHolderAsShown} as holder and {view.br.legalManufacturerAsShown} as legal manufacturer.</p>
      <p>Published <time dateTime={view.br.registrationPublicationDate}>{view.br.registrationPublicationDate}</time>. Anvisa CSV physical line {view.br.physicalLineIncludingHeader} in the {view.br.csvCaptureDate} capture.</p>
    </article>}
    {view.us&&<article aria-labelledby="tcoag-us-record">
      <h3 id="tcoag-us-record">United States · AccessGUDID label {view.us.identity.primaryDi}</h3>
      <p>{view.us.identity.brand.trim()}. The labeler is {view.us.identity.reportedLabeler}. AccessGUDID reports model {view.us.identity.versionModelNumber}; its catalogue number field is blank.</p>
      <p>Label record published <time dateTime={view.us.identity.devicePublishDate}>{view.us.identity.devicePublishDate}</time>; this public version is dated <time dateTime={view.us.identity.publicVersionDate}>{view.us.identity.publicVersionDate}</time>. Neither date establishes current authorization.</p>
      <p><a href={view.us.access.diUrl} target="_blank" rel="noreferrer">Exact AccessGUDID source (new tab)</a></p>
      {view.listings.length>0&&<ul>{view.listings.map(row=><li key={row.id}>{row.establishment}, FEI {row.fei}: {row.reportedRole} as filed for {row.label}. {row.detailHref&&<a href={row.detailHref}>Open FDA establishment record</a>}</li>)}</ul>}
      {view.historicUs&&<p><a href={view.historicUs.source} target="_blank" rel="noreferrer">Original FDA decision {view.historicUs.application} (new tab)</a>, dated {view.historicUs.date}, names {view.historicUs.applicant} and {view.historicUs.label}. Its submission cover prints catalogue {view.historicUs.catalogue}. This does not equate that catalogue number with the later label model.</p>}
    </article>}
    {view.canada&&<article aria-labelledby="tcoag-ca-record">
      <h3 id="tcoag-ca-record">Canada · licence {view.canada.licence.original_licence_no}, device {view.canada.device.device_id}</h3>
      <p>{view.canada.device.trade_name}. Health Canada names {view.canada.company} on the parent licence. The parent licence was first issued {view.canada.licence.first_licence_status_dt}; the device record was added {view.canada.device.first_licence_dt}. Both show the end date {view.canada.device.end_date}. A later data refresh does not change that recorded date.</p>
      {view.canada.source&&<p><a href={view.canada.source} target="_blank" rel="noreferrer">Exact Health Canada device source (new tab)</a></p>}
    </article>}
    <p>This comparison is limited to reviewed records. It does not show market availability, shipment routes, sites, transfers or whether a regulator has other records.</p>
  </section>;
}
