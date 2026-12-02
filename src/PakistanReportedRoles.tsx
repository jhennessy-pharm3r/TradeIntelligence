import {routeHref,type Route} from './model';
import {pakistanEvidenceMode,pakistanSupportingEvidence,type PakistanCuinComparison} from './pakistan-reported-roles';

function Dated({date}:{date:string}){
  return <time dateTime={date}>{date}</time>;
}

function SourceAudit({label,url,page,sha256,retrievedOn}:{
  label:string;url:string;page?:number;sha256:string;retrievedOn:string;
}){
  return <details>
    <summary>{label} audit source</summary>
    <dl><dt>Captured</dt><dd><Dated date={retrievedOn}/></dd><dt>SHA-256 of reviewed capture</dt><dd><code>{sha256}</code></dd></dl>
    <p><a href={url+(page?'#page='+page:'')} target="_blank" rel="noreferrer">Open original {label}{page?', page '+page:''} (new tab)</a></p>
  </details>;
}

function IdentifierComparison({c}:{c:PakistanCuinComparison}){
  return <section className="catalogue-reader" aria-labelledby="pakistan-cuin-title">
    <h3 id="pakistan-cuin-title">Separate CUIN comparison: two source observations</h3>
    <p>CUIN is the company identifier printed in these sources. These two names and identifier strings are shown as each source reports them. The comparison is not a link to the DRAP rows or to any facility identifier, or evidence of a legal rename, parent, current status, corporate location or country of activity.</p>
    <dl>
      <dt>Securities and Exchange Commission of Pakistan (SECP), historical auditor list</dt>
      <dd>{c.archive.name_as_shown} · CUIN {c.archive.cuin_as_shown}. PDF page {c.archive.page}, column header on page {c.archive.column_header_page}.</dd>
      <dt>Auditor-appointment field in the SECP row</dt><dd><Dated date={c.archive.auditor_appointment_date_as_shown}/> (not an incorporation or naming date).</dd>
      <dt>Company website, {c.selfReport.section}</dt><dd>{c.selfReport.name_as_shown} · CUIN {c.selfReport.cuin_as_shown}.</dd>
      <dt>Company’s self-reported incorporation date</dt><dd><Dated date={c.selfReport.incorporation_date_as_self_reported}/> (does not establish what name applied on that date).</dd>
      <dt>Format-only check</dt><dd>SECP {c.format.form}, PDF page {c.format.page}, shows {c.format.cuin_boxes} CUIN boxes. Padding the archive string for this comparison gives {c.reviewedComparison}. The two original strings above remain unchanged.</dd>
    </dl>
    <SourceAudit label="SECP auditor list" url={c.archive.url} page={c.archive.page} sha256={c.archive.sha256} retrievedOn={c.retrievedOn}/>
    <SourceAudit label="company legal page" url={c.selfReport.url} sha256={c.selfReport.sha256} retrievedOn={c.retrievedOn}/>
    <SourceAudit label="SECP format reference" url={c.format.url} page={c.format.page} sha256={c.format.sha256} retrievedOn={c.retrievedOn}/>
  </section>;
}

export function PakistanReportedRoles({route}:{route:Route}){
  const mode=pakistanEvidenceMode(route);
  if(mode==='none')return null;
  const view=pakistanSupportingEvidence(route);
  const opening=mode==='entry';
  return <section className="ledger pakistan-support" aria-labelledby="pakistan-support-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="pakistan-support-title">Pakistan supporting source evidence</h2>
    {opening?<p>See dated role observations and a separately sourced identifier comparison. Neither adds a published finding or trading partner.</p>:
      <p>Pakistan is the jurisdiction of the supporting public sources. These records are separate from published findings, totals and downloads. The search text also narrows this supporting view; it does not add these facts to the published results below.</p>}
    <p><a href={routeHref({...route,jurisdiction:opening?'PK':'',record:''})}>
      {opening?'View Pakistan supporting evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {view&&<>
      {!view.drap.length&&!view.comparison&&<p className="empty">No supporting Pakistan records match this search.</p>}
      {view.drap.length>0&&<section aria-labelledby="pakistan-drap-title">
        <h3 id="pakistan-drap-title">DRAP meeting minutes: as-reported roles</h3>
        <p>Drug Regulatory Authority of Pakistan (DRAP), Medical Device Board. These are dated table-row observations, not a count of decisions or entities.</p>
        <p>The importer, legal manufacturer and manufacturing-site labels are separate fields. A reported key or name does not establish an entity match, affiliation, partner role outside this record, current status, permission, a customs importer of record or movement. The regulator’s jurisdiction is not a site country.</p>
        {view.drap.map(({row,source,retrievedOn})=><article className="catalogue-reader" key={row.id} aria-labelledby={row.id}>
          <h4 id={row.id}>Meeting {row.meeting} · printed row {row.row}</h4>
          <dl>
            <dt>Meeting date</dt><dd><Dated date={row.meeting_date}/></dd>
            <dt>Printed row location</dt><dd>PDF page {row.page}, row {row.row}. Agenda {row.agenda_item}; header on PDF page {source.agenda_header_page}.</dd>
            <dt>Importer label</dt><dd>{row.importer_label_as_reported}</dd>
            <dt>Establishment key as shown</dt><dd>{row.reported_establishment_key}</dd>
            <dt>Legal manufacturer label</dt><dd>{row.legal_manufacturer_label_as_reported}</dd>
            <dt>Manufacturing-site label</dt><dd>{row.manufacturing_site_label_as_reported}</dd>
            <dt>Site city as shown</dt><dd>{row.site_city_as_reported}</dd>
            <dt>Site country</dt><dd>Not labeled in the site block.</dd>
          </dl>
          <SourceAudit label={`DRAP meeting ${source.meeting}`} url={source.url} page={row.page} sha256={source.sha256} retrievedOn={retrievedOn}/>
        </article>)}
      </section>}
      {view.comparison&&<IdentifierComparison c={view.comparison}/>}
    </>}
  </section>;
}
