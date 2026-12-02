import {routeHref,type Route} from './model';
import {canadaEquipmentMode,canadaEquipmentEvidence,canadaSourcePin,type CanadaEquipmentRow} from './canada-mdall-equipment';

import {CanadaAdditionalInstrumentEvidence,MdallDate as DateValue} from './CanadaAdditionalInstrumentEvidence';

function AuditLink({label,source}:{label:string;source:string}){
  const pin=canadaSourcePin(source);
  return pin?<li>
    <a href={pin.url} target="_blank" rel="noreferrer">Open {label} (new tab)</a><br/>
    SHA-256: <code>{pin.sha256}</code>
  </li>:null;
}

function EquipmentRow({entry}:{entry:CanadaEquipmentRow}){
  const {device:d,licence:l,identifiers,searchLocator,independentLocator}=entry;
  const titleId=`mdall-${l.original_licence_no}-${d.device_id}`;
  const archived=independentLocator.source==='dn-sta-r-max-archived.json';
  return <article className="catalogue-reader" aria-labelledby={titleId}>
    <h4 id={titleId}>{d.trade_name} · licence {l.original_licence_no}</h4>
    <dl>
      <dt>Licence name as filed</dt><dd>{l.licence_name}</dd>
      <dt>Company ID recorded on parent licence</dt><dd>{l.company_id}</dd>
      <dt>Licence first-issue date</dt><dd><DateValue date={l.first_licence_status_dt}/></dd>
      <dt>Licence end-date field</dt><dd><DateValue date={l.end_date}/></dd>
      <dt>MDALL database refresh</dt><dd><DateValue date={l.last_refresh_dt}/> (not a device activity date)</dd>
      <dt>MDALL internal device ID</dt><dd>{d.device_id}</dd>
      <dt>Device added to this licence</dt><dd><DateValue date={d.first_licence_dt}/></dd>
      <dt>Device removal from this licence</dt><dd><DateValue date={d.end_date}/></dd>
      <dt>Device source locators</dt><dd>
        Name response result {searchLocator.recordIndex+1} (1-based). {archived
          ?`Independently checked in archived name response, result ${independentLocator.recordIndex!+1}.`
          :'Independently checked in the exact device-ID response (single record).'}
      </dd>
    </dl>
    {d.device_id===812253&&<p>Both reviewed rows use device ID 812253 with different licences and dates. The single-record device-ID response shows licence 97027 only, not the older row. This does not establish a transfer or continuity between licences.</p>}
    <h5>Label identifiers in this exact licence–device record</h5>
    <ul aria-label="Label identifiers">
      {identifiers.map(r=><li key={r.recordIndex}>
        <strong>{r.device_identifier}</strong> · Added <DateValue date={r.first_licence_dt}/> · Removal: <DateValue date={r.end_date}/>. Identifier response result {r.recordIndex+1} (1-based).
      </li>)}
    </ul>
    <details>
      <summary>Audit sources for licence {l.original_licence_no}</summary>
      <ul>
        <AuditLink label="exact licence response" source={`licence-${l.original_licence_no}.json`}/>
        <AuditLink label="device name response" source={searchLocator.source}/>
        <AuditLink label={archived?'archived name response':'exact device-ID response'} source={independentLocator.source}/>
        <AuditLink label="label identifier response" source={`deviceidentifier-${d.device_id}.json`}/>
      </ul>
    </details>
  </article>;
}

export function CanadaEquipmentEvidence({route}:{route:Route}){
  const mode=canadaEquipmentMode(route);
  if(mode==='none')return null;
  const view=canadaEquipmentEvidence(route);
  const opening=mode==='entry';
  return <section className="ledger" aria-labelledby="canada-equipment-title">
    <p className="kicker">SOURCE COMPANIONS · SAME PUBLISHED PAIRS</p>
    <h2 id="canada-equipment-title">Canada equipment source companions</h2>
    {opening?<p>Browse a small set of dated Health Canada equipment records. Their source companions explain the same published findings.</p>:
      <p>Canada is the source jurisdiction. The search also narrows the source companions shown here. The companion audit and control rows are not included as separate findings, totals or downloads.</p>}
    <p><a href={routeHref({...route,jurisdiction:opening?'CA':'',record:''})}>
      {opening?'View Canada equipment source companions':'Return to all evidence jurisdictions'}
    </a></p>
    {view&&<>
      <p><strong>Source:</strong> {view.publisher}, Medical Devices Active Licence Listing (MDALL). Captured <DateValue date={view.retrievedOn}/>.</p>
      <p>These source companions explain the same Canada MDALL pairs in the published findings, not another cohort.</p>
      <p><strong>{view.displayedTotal} of {view.reviewedSupportingTuples}</strong> reviewed licence–device records in view. A pair is one record, not one distinct product, licence or company.</p>
      {view.equipment.length>0&&<><p><strong>MDALL company record:</strong> {view.company.company_name} (MDALL company ID {view.company.company_id}). The original equipment cohort cites this exact company ID in its parent licences. It does not identify a physical manufacturing site.</p>
      <details className="catalogue-reader"><summary>Audit company identity source</summary><ul><AuditLink label="exact company-ID response" source="company.json"/></ul></details></>}
      <p>Licence, device and identifier dates belong to their individual source rows. A device removal date is not a licence end date. A date not shown is not a status check. These records do not establish current status or availability, device location or movement, or identity in another market.</p>
      {!view.displayedTotal&&<p className="empty">No supporting equipment rows match this search.</p>}
      {view.equipment.length>0&&<section aria-labelledby="canada-mdall-exact">
        <h3 id="canada-mdall-exact">Reviewed MDALL equipment rows</h3>
        <p>Original equipment cohort. Search selects the exact licence–device rows; all reviewed identifiers on each selected row remain visible. The same identifier string can appear on more than one row without proving a shared identity or UDI.</p>
        {view.equipment.map(entry=><EquipmentRow key={`${entry.device.original_licence_no}:${entry.device.device_id}`} entry={entry}/>)}
      </section>}
      <CanadaAdditionalInstrumentEvidence rows={view.additionalEquipment} companies={view.instrumentCompanies} capturedOn={view.instrumentCapture}/>
      {view.controls.length>0&&<section className="catalogue-reader" aria-labelledby="canada-mdall-controls">
        <h3 id="canada-mdall-controls">Checked Max 3 name searches</h3>
        <p>These are results only for the literal MDALL substring requests shown below. An empty response is not proof that equipment is absent, unavailable or unlisted under another name.</p>
        <ul>{view.controls.map(c=><li key={c.query}><strong>{c.query}</strong> · {c.returnedRows} rows returned.</li>)}</ul>
        <details><summary>Audit checked name searches</summary><ul>
          {view.controls.map(c=><AuditLink key={c.query} label={`MDALL search for ${c.query}`} source={c.source}/>)}
        </ul></details>
      </section>}
      <p>{view.attribution} <a href={view.licenceUrl} target="_blank" rel="noreferrer">Read the data licence (new tab)</a></p>
    </>}
  </section>;
}
