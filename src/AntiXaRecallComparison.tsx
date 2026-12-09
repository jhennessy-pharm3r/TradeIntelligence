import type {Release,Route} from './model';
import {AsserachromRecallComparison} from './AsserachromRecallComparison';
import notices from './anti-xa-field-notices.runtime.json';
import {antiXaComparisonRoute,antiXaRecallComparison,antiXaSources} from './anti-xa-recall-comparison';

export function AntiXaRecallComparison({route,release,href}:{route:Route;release:Release;href:(target:Route)=>string}){
  return <><AsserachromRecallComparison route={route}/><AntiXaRecords route={route} release={release} href={href}/></>;
}

function AntiXaRecords({route,release,href}:{route:Route;release:Release;href:(target:Route)=>string}){
  const c=antiXaRecallComparison(route,release);
  if(!c)return null;
  const {ca,us}=antiXaSources;
  const showFieldNotices=c.showCa&&c.showUs&&c.rows.length===5&&us.id===notices.fdaEvent;
  return <section className="ledger" aria-labelledby="anti-xa-comparison-title">
    <p className="kicker">PRODUCT SAFETY · SUPPORTING EVIDENCE</p>
    <h2 id="anti-xa-comparison-title">STA Liquid Anti-Xa recall records</h2>
    <p>{c.showCa&&c.showUs?'Health Canada and the FDA describe actions that started on the same day, but the product lists are not identical.':c.showCa?'This view shows only the Health Canada record.':'This view shows only the product records under the selected FDA event.'} These are not shipment records, and this comparison does not confirm current recall status. Published counts and downloads are unchanged.</p>
    {c.showCa&&<p><a href={ca.url} target="_blank" rel="noreferrer">Health Canada {ca.id} (new tab)</a> · Type II · started {ca.start} · published {ca.posted} · updated {ca.updated}. Each Canadian row says all lots.</p>}
    {c.showUs&&<p><a href={us.url} target="_blank" rel="noreferrer">FDA event {us.id}, exact query (new tab)</a> · firm started {c.usInitiated} · FDA posted {c.usPosted}.</p>}
    <ul>{c.rows.map(r=><li key={r.ref}><article className="catalogue-reader">
      <h3>{r.name} {r.match==='device-id'?'· model':r.match==='direct'?'· REF':'·'} {r.ref}</h3>
      {c.showCa&&c.showUs&&r.match==='direct'&&<p>Both sources print this catalogue number.</p>}
      {c.showUs&&r.match==='device-id'&&c.identity&&<p>The FDA recall lists device ID {c.identity.deviceId}. <a href={c.identity.url} target="_blank" rel="noreferrer">AccessGUDID (new tab)</a> identifies model 58104 and leaves the catalogue-number field blank.</p>}
      {c.showCa&&c.showUs&&r.match==='canada'&&<p>Listed by Health Canada. This model is not named in the four reviewed FDA records for event 97287. That does not rule out other U.S. actions or distribution.</p>}
      {r.us&&<a href={r.us.url} target="_blank" rel="noreferrer">Open FDA recall {r.us.recallNumber} (new tab)</a>}
    </article></li>)}</ul>
    {showFieldNotices&&<details className="catalogue-reader" aria-label="Manufacturer notices for this comparison">
      <summary>Swiss and Romanian manufacturer notices</summary>
      <p>Both notices give manufacturer action reference <strong>{notices.manufacturerAction}</strong>. The dates below are the dates on the letters, not the dates the regulators posted them.</p>
      <ul>{notices.notices.map(n=><li key={n.url}><a href={n.url} target="_blank" rel="noreferrer">{n.authority}, letter dated {n.documentDate} (new tab)</a></li>)}</ul>
      <p>The two STA Satellite device IDs <strong>{notices.satelliteUdisInFdaRow.join(', ')}</strong> also appear in FDA recall Z-2473-2025. The two STA Satellite Max device IDs <strong>{notices.satelliteMaxUdisNotInFdaEvent.join(', ')}</strong> do not appear in the four reviewed FDA records for this event.</p>
      <p>Matching device IDs do not establish the same lots, shipments or reporting scope. This adds no FDA event or product recall record.</p>
    </details>}
    <details className="catalogue-reader"><summary>Source verification</summary>
      {c.showCa&&<p>Health Canada affected-product table · original HTML SHA-256 <code>{ca.sha256}</code></p>}
      {c.showUs&&<p>FDA exact-event query · data updated {us.vintage} · original JSON SHA-256 <code>{us.sha256}</code></p>}
    </details>
    {route.page==='products'&&<p><a href={href({...antiXaComparisonRoute(route.jurisdiction),q:route.q})}>Open these recall records in Regulatory Exposure</a></p>}
  </section>;
}
