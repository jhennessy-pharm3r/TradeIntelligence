import type {Claim,Route,Source} from './model';
import {tcoagCroHistory} from './tcoag-cro-history';

function DateValue({date,asShown}:{date:string;asShown?:string}){
  return <time dateTime={date}>{asShown??date}</time>;
}

export function TcoagCroHistory({route,claim,source}:{route:Route;claim:Claim;source:Source}){
  const approved=tcoagCroHistory(route,claim,source);
  if(!approved)return null;
  const {notice,register,publisher,retrievedOn}=approved;
  return <section className="catalogue-reader" aria-labelledby="tcoag-cro-title">
    <h4 id="tcoag-cro-title">Irish CRO: company name history</h4>
    <p>Supporting source evidence from {publisher} for company number <strong>{notice.companyNumberAsShown}</strong>. This is a historical name registration, not a new company or transaction finding.</p>
    <div className="catalogue-reader-grid">
      <section className="catalogue-reader-panel" aria-labelledby="tcoag-cro-gazette">
        <h5 id="tcoag-cro-gazette">CRO Gazette name registration</h5>
        <dl>
          <dt>Former name as shown</dt><dd>{notice.previousNameAsShown}</dd>
          <dt>New name as shown</dt><dd>{notice.newNameAsShown}</dd>
          <dt>Name change registered</dt><dd><DateValue date={notice.nameChangeRegisteredOn} asShown={notice.nameChangeDateAsShown}/></dd>
          <dt>Gazette issue date</dt><dd><DateValue date={notice.gazetteIssueDate}/></dd>
          <dt>Report window in the Gazette</dt><dd><DateValue date={notice.reportWindowStart}/> to <DateValue date={notice.reportWindowEnd}/></dd>
          <dt>Location in the source</dt><dd>Physical PDF page {notice.physicalPage}, printed page {notice.printedPage}; {notice.table}, {notice.tableSide}-hand table, row {notice.rowOnSide}.</dd>
        </dl>
      </section>
      <section className="catalogue-reader-panel" aria-labelledby="tcoag-cro-record">
        <h5 id="tcoag-cro-record">CRO Company Records extract</h5>
        <dl>
          <dt>Exact company number</dt><dd>{register.companyNumberAsShown}</dd>
          <dt>Name field in captured record</dt><dd>{register.companyNameAsShown}</dd>
          <dt>Company registration date field</dt><dd><DateValue date={register.companyRegistrationDateField}/></dd>
          <dt>Name-effective date field</dt><dd><DateValue date={register.nameEffectiveDateField}/></dd>
          <dt>Location in the source</dt><dd><code>{register.member}</code>, record {register.logicalRecordIncludingHeader.toLocaleString('en-IE')} including header.</dd>
        </dl>
      </section>
    </div>
    <p>The register’s name-effective field agrees with the Gazette change date, not the Gazette issue or company registration dates. Neither source verifies current company or licensing status, parentage, a site or FEI, operations, or current ties. This does not date or establish a link to the separate Trinity business-assets transaction or Stago’s group statement.</p>
    <details>
      <summary>Audit the Gazette and register sources</summary>
      <dl>
        <dt>Originals captured</dt><dd><DateValue date={retrievedOn}/> UTC</dd>
        <dt>Register member packaging timestamp</dt><dd>{register.memberPackagingTimeWithoutZone.replace('T',' ')} (no time zone stated; not a company date)</dd>
        <dt>Gazette PDF SHA-256</dt><dd><code>{notice.sha256}</code></dd>
        <dt>Company Records ZIP SHA-256</dt><dd><code>{register.archiveSha256}</code></dd>
        <dt>Company Records CSV SHA-256</dt><dd><code>{register.memberSha256}</code></dd>
      </dl>
      <p><a href={notice.url+'#page='+notice.physicalPage} target="_blank" rel="noreferrer">Open original Gazette, page {notice.physicalPage} (new tab)</a></p>
      <p><a href={register.catalogueUrl} target="_blank" rel="noreferrer">Open the CRO Company Records catalogue (new tab)</a></p>
    </details>
    <p><strong>Register metadata only:</strong> {register.attribution} <a href={register.licenceUrl} target="_blank" rel="noreferrer">Read CC BY 4.0 (new tab)</a>. This licence is not asserted for the Gazette.</p>
  </section>;
}
