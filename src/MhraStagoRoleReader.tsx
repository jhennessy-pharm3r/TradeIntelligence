import {routeHref,type Route} from './model';
import {mhraRoleView} from './mhra-stago-role-reader';

const date=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const captureLabel=(value:string)=>date.format(new Date(value+'T00:00:00Z'));

export function MhraStagoRoleReader({route}:{route:Route}){
 const v=mhraRoleView(route);
 if(!v)return null;
 return <section className="ledger" aria-labelledby="mhra-stago-responsible-title">
  <p className="kicker">UNITED KINGDOM · MHRA PUBLIC REGISTRY</p>
  <h2 id="mhra-stago-responsible-title">Stago UK responsible-person records</h2>
  {v.mode==='entry'?<p><a href={routeHref({...route,jurisdiction:'GB',record:''})}>See the UK responsible-person records</a></p>:<>
   <p>The MHRA register names who serves as the UK Responsible Person for each manufacturer below. This role does not identify an importer, supplier, owner, operating site or shipment.</p>
   <p>Checked <time dateTime={v.captureDateUtc}>{captureLabel(v.captureDateUtc)}</time>. <strong>{v.rows.length} manufacturer {v.rows.length===1?'profile':'profiles'}</strong>; {v.deviceGroupRows} registry device-group rows and {v.nestedBrandNameRegistrationRows} nested brand-name registration rows.</p>
   <p>Counts represent registry rows, not distinct products, models or approvals. This is a source snapshot and does not establish present authorization.</p>
   <details className="catalogue-reader">
    <summary>What the MHRA register covers</summary>
    <p>The MHRA guidance separates Great Britain from Northern Ireland. It says non-custom-made devices placed on the Northern Ireland market have used EUDAMED registration, not separate MHRA registration, since <time dateTime="2026-05-28">28 May 2026</time>. These records do not establish Northern Ireland coverage.</p>
    <p>PARD does not publish registrations for in vitro diagnostic devices undergoing performance evaluation. Public brand and trade names began displaying on <time dateTime="2026-02-23">23 February 2026</time>. That is a visibility date, not a product approval date.</p>
    <p>Source: MHRA / GOV.UK. <a href="https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market#registration-for-the-northern-ireland-market" target="_blank" rel="noreferrer">Northern Ireland registration</a> · <a href="https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market#public-register-of-manufacturers" target="_blank" rel="noreferrer">Public register coverage and guidance history</a></p>
   </details>
   <div className="catalogue-reader">
    {v.rows.map(r=><article key={r.registryManufacturerId} aria-label={r.registryManufacturerName}>
     <h3>{r.registryManufacturerName}</h3>
     <dl>
      <dt>Manufacturer country</dt><dd>{r.manufacturerCountry}</dd>
      <dt>UK Responsible Person</dt><dd>{r.responsiblePerson}</dd>
      <dt>MHRA profile number</dt><dd>{r.registryManufacturerId}</dd>
      <dt>Device-group rows</dt><dd>{r.deviceGroupRows}</dd>
      <dt>Nested brand-name registration rows</dt><dd>{r.nestedBrandNameRegistrationRows}</dd>
     </dl>
     <details>
      <summary>Audit the {r.registryManufacturerName} registry record</summary>
      <p>Responsible-person registry ID: {r.responsiblePersonRegistryId}. Manufacturer profile last updated as shown by MHRA: <time dateTime={r.manufacturerRecordLastUpdatedAsFiled.slice(0,10)}>{captureLabel(r.manufacturerRecordLastUpdatedAsFiled.slice(0,10))}</time>. This is a record update, not the date the role began.</p>
      <p><a href={'https://pard.mhra.gov.uk/manufacturer-details/'+r.registryManufacturerId} target="_blank" rel="noreferrer">Open original MHRA profile {r.registryManufacturerId}</a></p>
     </details>
    </article>)}
   </div>
   <p>Source: MHRA Public Access Registration Database. Supporting context only; not part of published findings or exports.</p>
  </>}
 </section>;
}
