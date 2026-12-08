import alert from './us-device-import-alert.runtime.json';

const publicationDate = new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(alert.published));

export function UsDeviceImportAlert(){
  return <details className="rex-source-record" data-testid="us-device-import-alert">
    <summary><span><strong>U.S. FDA import alert {alert.number} was revised</strong><small>Published {publicationDate} · Regulatory context only</small></span></summary>
    <dl>
      <dt>What changed</dt><dd>{alert.changed} This is separate from delaying, denying, limiting or refusing a foreign facility inspection.</dd>
      <dt>What the alert does</dt><dd>FDA may hold covered entries from firms on its Red List without physically examining the goods. An alert listing is not a refusal for a specific entry.</dd>
      <dt>What we checked for Stago</dt><dd>{alert.exactMatches===0?'No exact name matched.':'Exact name matches require identity review.'} We compared {alert.namesChecked} distinct filed names in our Stago organization evidence with {alert.firmsListed} firm headings on this alert. This was not a search of all affiliates or alerts and does not establish clearance, a shipment, or a Stago compliance finding.</dd>
    </dl>
    <a href={alert.url} target="_blank" rel="noreferrer">Open FDA import alert {alert.number} (new tab)</a>
  </details>;
}
