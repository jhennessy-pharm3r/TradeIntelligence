import {Fragment} from 'react';
import {mdallLicenceUrl,mdallPair,type MdallScope} from './mdall-policy';
import {routeHref} from './model';
import {MdallDate} from './CanadaAdditionalInstrumentEvidence';
import {MdallLicenceReferenceLink} from './MdallLicenceBridge';

export function MdallCanonicalDetail({scope}:{scope:MdallScope}){
  const pair=mdallPair(scope.licenceNumber,scope.deviceId);
  const companion=routeHref({page:'products',record:'',q:pair,jurisdiction:'CA'});
  return <section className="catalogue-reader" aria-labelledby="mdall-canonical-title">
    <h4 id="mdall-canonical-title">Health Canada licence and device evidence</h4>
    <dl>
      <dt>Parent licence number</dt><dd>{scope.licenceNumber}</dd>
      <dt>Internal device ID</dt><dd>{scope.deviceId}</dd>
      <dt>Company ID recorded on parent licence</dt><dd>{scope.filedCompanyId}</dd>
      <dt>Name in separate company record</dt><dd>{scope.filedCompanyName}</dd>
      <dt>Device added to the parent licence</dt><dd><MdallDate date={scope.deviceAdded}/></dd>
      <dt>Device removed as recorded</dt><dd><MdallDate date={scope.deviceRemoved}/></dd>
      <dt>Parent licence first issue</dt><dd><MdallDate date={scope.parentFirstIssue}/></dd>
      <dt>Parent licence end as recorded</dt><dd><MdallDate date={scope.parentEnd}/></dd>
      <dt>MDALL database refresh date</dt><dd><MdallDate date={scope.parentRefresh}/></dd>
    </dl>
    <p>These are different dates. A blank or historical date does not establish current licence or device status. Class numbers, if printed in a label, are not a risk-class assessment.</p>
    <details><summary>Audit the parent licence and company name separately</summary>
      <dl>{([[`Parent licence ${scope.licenceNumber}`,scope.parentAudit],[`MDALL company ${scope.filedCompanyId}`,scope.companyAudit]] as const).map(([label,witness])=>
        <Fragment key={label}><dt>{label}</dt><dd>{witness.locator}; retrieved {witness.retrievedAt}. SHA-256: <code>{witness.sha256}</code>.{' '}
          <a href={witness.url} target="_blank" rel="noreferrer">Open {label} original (new tab)</a></dd></Fragment>)}</dl></details>
    <p><a href={companion}>Read the existing source companion for {pair}</a>. It explains the same record and is not another finding.</p>
    <MdallLicenceReferenceLink scope={scope}/>
    <p>Health Canada — Medical Devices Active Licence Listing. Contains information licensed under the <a href={mdallLicenceUrl} target="_blank" rel="noreferrer">Open Government Licence – Canada</a>.</p>
  </section>;
}
