import {routeHref,type Route} from './model';
import {mdallStatus,selectCanadaLicenceCohort} from './canada-mdall-licence-cohort';
import {MdallDate as DateValue} from './CanadaAdditionalInstrumentEvidence';

const original=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label} (new tab)</a>;

export function CanadaLicenceCohort({route}:{route:Route}){
  const result=selectCanadaLicenceCohort(route);
  if(!result)return null;
  return <section className="ledger" aria-labelledby="canada-licence-cohort-title">
    <p className="kicker">SUPPORTING SOURCE RECORDS</p>
    <h2 id="canada-licence-cohort-title">Canadian device licences by filed company</h2>
    <p>Health Canada's Medical Devices Active Licence Listing. Captured <DateValue date={result.capturedOn}/>. Licence status is shown as recorded at the dated regulator refresh.</p>
    <p>A licence can list several devices. A device can be removed while its parent licence remains active. These records do not establish current stock, ownership, exact catalogue numbers or shipments.</p>
    {result.groups.map(group=><details className="catalogue-reader" key={group.companyId}
      open={result.hasQuery||undefined}>
      <summary>{group.filedName} · {group.licences.length} selected licence {group.licences.length===1?'record':'records'}</summary>
      <p>For this exact filed company, the <DateValue date={group.sourceRefreshDates[0]}/> refresh recorded{' '}
        <strong>{group.totalLicences} licences</strong>: {group.byStatus.I??0} issued/active,{' '}
        {group.byStatus.O??0} discontinued at renewal, {group.byStatus.C??0} cancelled.
        These are all statuses returned for this company ID, not a product count.</p>
      {group.licences.length===0&&<p>No individual licence rows were selected for this company in this audit.</p>}
      {group.licences.map(licence=><article key={licence.original_licence_no} className="catalogue-reader"
        aria-labelledby={'mdall-cohort-'+licence.original_licence_no}>
        <h3 id={'mdall-cohort-'+licence.original_licence_no}>{licence.licence_name} · licence {licence.original_licence_no}</h3>
        <dl>
          <dt>Licence status at source refresh</dt><dd>{mdallStatus(licence.licence_status)}</dd>
          <dt>Licence first issued</dt><dd><DateValue date={licence.first_licence_status_dt}/></dd>
          <dt>Licence end date</dt><dd><DateValue date={licence.end_date}/></dd>
        </dl>
        <p>{original(licence.source.url,'Open exact Health Canada licence')}</p>
        <ul aria-label="Reviewed devices under this licence">
          {licence.devices.map(device=><li key={device.device_id}>
            <a href={routeHref({...route,q:`${device.original_licence_no}/${device.device_id}`})}>{device.trade_name} · device {device.device_id}</a>
            <p>Added <DateValue date={device.first_licence_dt}/>. Device end date: <DateValue date={device.end_date}/>.</p>
            {original(device.source.url,'Open exact Health Canada device')}
          </li>)}
        </ul>
      </article>)}
      <p>{original(group.source.url,'Open this company’s Health Canada licence results')}</p>
    </details>)}
    <p>Contains information licensed under the {original('https://open.canada.ca/en/open-government-licence-canada','Open Government Licence – Canada')}.</p>
  </section>;
}
