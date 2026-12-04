import {Fragment} from 'react';
import type {Claim,Route,Source} from './model';
import {tcoagCroOrganizationEvidence} from './tcoag-cro-history';
import bray from '../lanes/c02-ie-bray/runtime.json' with {type:'json'};

function DateValue({date,asShown}:{date:string;asShown?:string}){
  return <time dateTime={date}>{asShown??date}</time>;
}

function BrayAddressEvidence(){
  const {planning,npad,sources}=bray;
  return <section className="catalogue-reader" aria-labelledby="tcoag-bray-title">
    <h4 id="tcoag-bray-title">Bray business address and planning history</h4>
    <p>One planning application in the national register, linked to this company by the local council’s published record. This is not an additional site.</p>
    <section className="catalogue-reader-panel" aria-labelledby="tcoag-bray-plan">
        <h5 id="tcoag-bray-plan">Wicklow planning case {planning.localApplicationNumber}</h5>
        <dl>
          <dt>Address in national register</dt><dd>{planning.nationalAddressAsListed.split(' , ').join(', ')}</dd>
          <dt>Application received</dt><dd><DateValue date={planning.receivedOn}/></dd>
          <dt>Decision</dt><dd>Conditional, <DateValue date={planning.decisionOn}/></dd>
          <dt>Grant date in national register</dt><dd><DateValue date={planning.grantDateField}/></dd>
          <dt>Expiry date in national register</dt><dd><DateValue date={planning.expiryDateField}/></dd>
        </dl>
        <p>One case appears in both the national points and sites layers under number {planning.nationalApplicationNumber}. The grant and expiry dates are as recorded in that register.</p>
      </section>
    <p>These sources do not establish that the works were carried out, current planning status or operations, a mapped site, or a link to any FDA facility or imports.</p>
    <details>
      <summary>Audit the Bray address sources</summary>
      <ul>
        <li><a href={sources.recv.url+'#page='+sources.recv.physicalPage} target="_blank" rel="noreferrer">Council received register, page {sources.recv.physicalPage} (new tab)</a> · Report dated <DateValue date={sources.recv.reportDate}/> · SHA-256 <code>{sources.recv.sha256}</code></li>
        <li><a href={sources.grant.url+'#page='+sources.grant.physicalPage} target="_blank" rel="noreferrer">Council granted register, page {sources.grant.physicalPage} (new tab)</a> · Report dated <DateValue date={sources.grant.reportDate}/> · SHA-256 <code>{sources.grant.sha256}</code></li>
        <li><a href={sources.pts.url} target="_blank" rel="noreferrer">National register, points layer (new tab)</a> · Object {sources.pts.objectId} · SHA-256 <code>{sources.pts.sha256}</code></li>
        <li><a href={sources.site.url} target="_blank" rel="noreferrer">National register, sites layer (new tab)</a> · Object {sources.site.objectId} · SHA-256 <code>{sources.site.sha256}</code></li>
        </ul>
      <p>Originals checked <DateValue date={bray.retrievedOn}/> UTC. National register data: <a href={npad.catalogueUrl} target="_blank" rel="noreferrer">{npad.dataset}</a> by the {npad.publisher}, <a href={npad.licenceUrl} target="_blank" rel="noreferrer">{npad.licence}</a>. The county PDFs are linked for corroboration; this licence is not asserted for them.</p>
    </details>
  </section>;
}

type FilingIndex=NonNullable<NonNullable<ReturnType<typeof tcoagCroOrganizationEvidence>>['filing']>;
function CroAnnualFilingIndex({filing}:{filing:FilingIndex}){
  const {filings,catalogueEvidence}=filing;
  return <section aria-labelledby="tcoag-cro-filing-title">
    <h5 id="tcoag-cro-filing-title">Annual filing index</h5>
    <p>Financial statement submission index for <strong>{filing.companyNameAsFiled}</strong>, CRO <strong>{filing.companyNumber}</strong>. These are the exact matches in the three selected CRO year-labelled resources, not the underlying statements or a complete filing history.</p>
    <div className="catalogue-reader-grid">
      {filings.map(entry=><article className="catalogue-reader-panel" key={entry.submissionNumber} aria-label={'CRO filing '+entry.submissionNumber}>
        <p><strong>{entry.submissionNumber}</strong> · CRO resource year {entry.yearLabel}</p>
        <dl>
          <dt>Accounts to</dt><dd><DateValue date={entry.accountsTo}/></dd>
          <dt>Submission effective date (CRO field)</dt><dd><DateValue date={entry.submissionEffective}/></dd>
          <dt>Received by CRO</dt><dd><DateValue date={entry.submissionReceived}/></dd>
        </dl>
      </article>)}
    </div>
    <p>These are separate source fields shown as calendar dates. Submission effective does not date a change of ownership or operations. Receipt does not mean signature, approval, or publication. These entries establish no operating site or trade activity.</p>
    <details>
      <summary>Audit the annual filing index</summary>
      <dl>
        <dt>Originals captured</dt><dd><DateValue date={filing.capturedOnUtc}/> UTC</dd>
        <dt>Resource catalogue locator and SHA-256</dt><dd><code>{catalogueEvidence.locator}</code> · <code>{catalogueEvidence.sha256}</code></dd>
        {filings.map(entry=><Fragment key={entry.submissionNumber}>
          <dt>{entry.submissionNumber} source locator and SHA-256</dt>
          <dd>Resource <code>{entry.resourceId}</code> · <code>{entry.locator}</code> · <code>{entry.sha256}</code></dd>
        </Fragment>)}
      </dl>
    </details>
    <p><strong>Filing index metadata only:</strong> Contains Irish Public Sector Data from {filing.publisher}, licensed under <a href={filing.licenceUrl} target="_blank" rel="noreferrer">CC BY 4.0 (new tab)</a>. <a href={filing.catalogueUrl} target="_blank" rel="noreferrer">Open the official CRO filing catalogue (new tab)</a>.</p>
  </section>;
}

export function TcoagCroHistory({route,claim,source}:{route:Route;claim:Claim;source:Source}){
  const approved=tcoagCroOrganizationEvidence(route,claim,source);
  if(!approved)return null;
  const {notice,register,publisher,retrievedOn}=approved.history;
  return <><section className="catalogue-reader" aria-labelledby="tcoag-cro-title">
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
    {approved.filing&&<CroAnnualFilingIndex filing={approved.filing}/>}
  </section>{claim.id===bray.subjectClaimId&&notice.companyNumberAsShown===bray.companyNumber&&<BrayAddressEvidence/>}</>;
}
