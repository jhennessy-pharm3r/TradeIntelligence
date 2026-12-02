import {routeHref,type Route} from './model';
import {canadaCorporateMode,canadaCorporatePublisher,canadaCorporateRows} from './stago-canada-organization';

export function StagoCanadaOrganization({route}:{route:Route}){
  const mode=canadaCorporateMode(route);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const rows=canadaCorporateRows(route);
  return <section className="ledger" aria-labelledby="stago-ca-corporate-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="stago-ca-corporate-title">Canada company history</h2>
    {entry?<p>Read how Stago described its Canadian company in three public statements.</p>:
      <p>Three first-party company statements, not independent legal records. The search matches the displayed company names, wording, publisher and source dates literally.</p>}
    <p><a href={routeHref({...route,jurisdiction:entry?'CA':'',record:''})}>
      {entry?'View Canada company history':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&<>
      <p>These observations do not show a change from affiliate to subsidiary, an incorporation date, current ownership or equity, a physical site, a trading partner, or trade activity. They are separate from Health Canada product evidence and are not included in the published findings, map, totals or exports.</p>
      {!rows.length?<p className="empty">No selected Canada company statements match this search. This is not evidence that other records do not exist.</p>:
        rows.map(row=><article key={row.id} className="catalogue-reader" aria-labelledby={'stago-ca-'+row.id}>
          <h3 id={'stago-ca-'+row.id}>{row.label}</h3>
          <p>{row.statement}{row.id==='establishment'?' The source provides a year only.':row.id==='subsidiary'?' The profile gives no statement date; retrieval is not an ownership date.':''}</p>
          <dl>
            <dt>{row.dateLabel}</dt><dd><time dateTime={row.date}>{row.date}</time></dd>
            <dt>Company name as printed</dt><dd>{row.subject}</dd>
            {'otherParty' in row&&<><dt>French company as named in the statement</dt><dd>{row.otherParty}</dd></>}
            <dt>Publisher</dt><dd>{canadaCorporatePublisher}</dd>
          </dl>
          <details>
            <summary>Audit this source</summary>
            <dl><dt>Source location</dt><dd>{row.source.locator}</dd>
              <dt>Original checked</dt><dd>{row.source.bytes.toLocaleString('en-US')} bytes; SHA-256 <code>{row.source.sha256}</code></dd></dl>
            <p>Selected facts only; original content is not reproduced.</p>
            <p><a href={row.source.url} target="_blank" rel="noreferrer">Open Stago original (new tab)</a></p>
          </details>
        </article>)}
    </>}
  </section>;
}
