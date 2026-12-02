import {canadaInstrumentSourcePin,type CanadaFiledCompany,type CanadaInstrumentRow} from './canada-mdall-equipment';

export function MdallDate({date}:{date:string|null}){
  return date?<time dateTime={date}>{date}</time>:<>Not shown in this row</>;
}

function AuditPin({source,label}:{source:string;label:string}){
  const pin=canadaInstrumentSourcePin(source);
  return pin?<li>
    <a href={pin.url} target="_blank" rel="noreferrer">Open {label} (new tab)</a><br/>
    SHA-256: <code>{pin.sha256}</code>
  </li>:null;
}

export function CanadaAdditionalInstrumentEvidence({rows,companies,capturedOn}:{
  rows:CanadaInstrumentRow[];companies:CanadaFiledCompany[];capturedOn:string;
}){
  if(!rows.length)return null;
  const companyById=new Map(companies.map(company=>[company.company_id,company]));
  return <section aria-labelledby="canada-mdall-instruments">
    <h3 id="canada-mdall-instruments">Additional MDALL instrument records</h3>
    <p>These are separately reviewed licence–device records, captured <MdallDate date={capturedOn}/>. Each filed label identifies an instrument or analyzer. “CLASS 2” and “CLASS 3” are part of two printed names, not risk-class assessments. No label identifiers were reviewed in this cohort.</p>
    <p>The parent licence records a company ID; the separate MDALL company record provides the name. This does not establish who manufactured or owns a device. A repeated label or parent licence is not a device match.</p>
    {rows.map(row=>{
      const {device:d,licence:l}=row;
      const company=companyById.get(row.filedCompanyId);
      const id=`mdall-${l.original_licence_no}-${d.device_id}`;
      return <article key={id} className="catalogue-reader" aria-labelledby={id}>
        <h4 id={id}>{d.trade_name} · licence {l.original_licence_no}</h4>
        <dl>
          <dt>MDALL internal device ID</dt><dd>{d.device_id}</dd>
          <dt>Company ID recorded on parent licence</dt><dd>{l.company_id}</dd>
          <dt>Name in separate company record</dt><dd>{company?.company_name??'Not shown in the reviewed company record'}</dd>
          <dt>Licence first-issue date</dt><dd><MdallDate date={l.first_licence_status_dt}/></dd>
          <dt>Licence end-date field</dt><dd><MdallDate date={l.end_date}/></dd>
          <dt>Device added to this licence</dt><dd><MdallDate date={d.first_licence_dt}/></dd>
          <dt>Device removal from this licence</dt><dd><MdallDate date={d.end_date}/></dd>
          <dt>MDALL database refresh</dt><dd><MdallDate date={l.last_refresh_dt}/> (not a device activity date)</dd>
          <dt>Source locations</dt><dd>Name response result {row.discovery.zeroBasedResultIndex+1} (1-based); exact device and parent-licence responses (one object each).</dd>
        </dl>
        <details>
          <summary>Audit licence {l.original_licence_no}, device {d.device_id}</summary>
          <ul>
            <AuditPin label="exact device-ID response" source={row.deviceSource.sourceKey}/>
            <AuditPin label="exact parent-licence response" source={row.licenceSource.sourceKey}/>
            {company&&<AuditPin label="exact MDALL company-ID response" source={company.sourceKey}/>}
            <AuditPin label="device name response" source={row.discovery.sourceKey}/>
          </ul>
        </details>
      </article>;
    })}
  </section>;
}
