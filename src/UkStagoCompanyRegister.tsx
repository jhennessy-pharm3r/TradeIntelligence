import {useLayoutEffect,useRef} from 'react';
import {routeHref,type Route} from './model';
import {ukHistoricalStagoEvidence,ukHistoricalStagoKey,ukStagoAdministrativeIndex,ukStagoControlFilings,ukStagoEvidence,ukStagoEvidenceMode} from './uk-stago-company-register';

const auditLabels:Readonly<Record<string,string>>={
  'overview.html':'Companies House overview',
  'history.html':'Companies House incorporation index',
  'filing.pdf':'Companies House incorporation certificate, page 1',
  'closing.html':'Trinity Biotech May 5 announcement (SEC EDGAR)',
  'july.html':'Trinity Biotech July 29 results (SEC EDGAR)',
  'fy2010.html':'Trinity Biotech FY2010 annual report (SEC EDGAR)',
};
const Dated=({date}:{date:string})=><time dateTime={date}>{date}</time>;

function UkStagoAdministrativeDates({index}:{index:NonNullable<ReturnType<typeof ukStagoAdministrativeIndex>>}){
  return <section aria-labelledby="uk-stago-filing-index-title">
    <h4 id="uk-stago-filing-index-title">Selected Companies House filing dates</h4>
    <p>First-page filing index for <strong>{index.companyNameAsIndexed}</strong>, company number <strong>{index.companyNumber}</strong>. These are selected index entries, not the filing documents or a complete filing history.</p>
    <div className="catalogue-reader-grid">
      {index.rows.map(row=><section className="catalogue-reader-panel" key={row.indexDataRow} aria-label={row.formCode+' · index row '+row.indexDataRow}>
        <h5>{row.formCode} · index row {row.indexDataRow}</h5>
        <dl>
          <dt>Filing date shown in the index</dt><dd><Dated date={row.filingDateAsIndexed}/></dd>
          <dt>Date stated in the index description</dt><dd><Dated date={row.distinctDateAsDescribed}/> · {row.distinctDateRole}</dd>
        </dl>
      </section>)}
    </div>
    <p>Both CS01 rows are listed. The dates do not say what changed or whether one entry corrected or superseded the other. The SH01 description does not verify the allotment or its terms. None establish ownership, operations, a physical site or trade.</p>
    <details>
      <summary>Audit the selected filing-index rows</summary>
      <dl>
        <dt>Publisher</dt><dd>{index.publisher}</dd>
        <dt>Original page captured</dt><dd><Dated date={index.capturedOnUtc}/> UTC</dd>
        <dt>Locator</dt><dd>Filing history, page 1 · <code>{index.evidence.locator}</code></dd>
        <dt>Original page SHA-256</dt><dd><code>{index.evidence.sha256}</code></dd>
      </dl>
      <p>Reproduces selected Companies House factual index metadata only. It does not reproduce third-party filing documents or assert reuse rights for them.</p>
    </details>
  </section>;
}

function UkStagoControlStatus({status}:{status:NonNullable<ReturnType<typeof ukStagoControlFilings>>}){
  const register=status.sources.find(s=>s.file==='register.html');
  return <section aria-labelledby="uk-stago-control-title">
    <h4 id="uk-stago-control-title">Filed control status</h4>
    <p>The Companies House register showed {status.register.activePersons} active listed persons and {status.register.activeStatements} active statement when checked on <Dated date={status.checkedOn}/>. {register&&<a href={register.url} target="_blank" rel="noreferrer">Open the public control register</a>}</p>
    <div className="catalogue-reader-grid">
      {status.filings.map(f=>{
        const original=status.sources.find(s=>s.file===(f.code==='PSC07'?'cessation.pdf':'statement.pdf'));
        return <section className="catalogue-reader-panel" aria-label={f.code+' control filing'} key={f.code}>
          <h5>{f.code} · {f.code==='PSC07'?'Previous person ceased':'Company statement'}</h5>
          <dl><dt>Received for filing</dt><dd><Dated date={f.received}/></dd>
            <dt>{f.code==='PSC07'?'Date ceased as filed':'Relevant date as filed'}</dt><dd><Dated date={f.effectiveDateAsFiled}/></dd></dl>
          <p>{f.code==='PSC07'?'The form reports when the previous individual ceased to be a person with significant control.':'The company filed that it had no identified registrable person or relevant legal entity under the form’s definition.'}</p>
          {original&&<p><a href={original.url+'#page='+f.pdfPage} target="_blank" rel="noreferrer">Open {f.code} original, page {f.pdfPage}</a></p>}
        </section>;
      })}
    </div>
    <p>These filings do not say the company has no owners, identify the current owner, or date the Stago Group transaction.</p>
  </section>;
}

export function UkStagoCompanyRegister({route}:{route:Route}){
  const mode=ukStagoEvidenceMode(route);
  const old=ukHistoricalStagoEvidence(route);
  const heading=useRef<HTMLHeadingElement>(null);
  const opener=useRef<HTMLAnchorElement>(null);
  const navigated=useRef(false);
  useLayoutEffect(()=>{
    if(!navigated.current)return;
    if(old&&route.q===ukHistoricalStagoKey)heading.current?.focus();
    else if(mode==='support'&&!route.q)opener.current?.focus();
    else navigated.current=false;
  },[old,route.q,mode]);
  if(mode==='none')return null;
  const view=ukStagoEvidence(route);
  const administrativeIndex=ukStagoAdministrativeIndex(route);
  const controlStatus=ukStagoControlFilings(route);
  const isEntry=mode==='entry';
  return <section className="ledger" aria-labelledby="uk-register-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="uk-register-title">United Kingdom company register evidence</h2>
    {isEntry?<p>See selected Companies House identity records and their documented dates.</p>:
      <p>Search here is a literal match on selected register fields. This evidence is separate from published findings, totals and exports.</p>}
    <p><a href={routeHref({...route,jurisdiction:isEntry?'GB':'',record:''})}>
      {isEntry?'View United Kingdom register evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!isEntry&&!route.q&&<p><a ref={opener} href={routeHref({...route,q:ukHistoricalStagoKey})} onClick={e=>{
      if(e.button===0&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)navigated.current=true;
    }}>View historical TCOAG UK register evidence ({ukHistoricalStagoKey})</a></p>}
    {!isEntry&&(old?<article className="catalogue-reader" aria-labelledby="uk-register-company">
      <h3 id="uk-register-company" tabIndex={-1} ref={heading}>{old.ukRegister.registeredName}</h3>
      <dl><dt>Company number</dt><dd>{old.ukRegister.companyNumber}</dd>
        <dt>Companies House status at capture</dt><dd>{old.ukRegister.statusAtCapture} · captured <Dated date={old.retrievedOnUtc}/> UTC</dd>
        <dt>Incorporated on</dt><dd><Dated date={old.ukRegister.incorporatedOn}/></dd>
        <dt>Previous name as recorded</dt><dd>{old.ukRegister.priorName.name}, <Dated date={old.ukRegister.priorName.periodFrom}/> to <Dated date={old.ukRegister.priorName.periodTo}/>.</dd>
        {old.indexEvents.flatMap(event=>{
          if(event.indexType==='RESOLUTIONS'&&event.resolutionDate)return [<dt key="res-label">Name-change resolution (index description)</dt>,<dd key="res-date"><Dated date={event.resolutionDate}/></dd>];
          if(event.indexType==='CONNOT')return [<dt key="name-label">Name-change notice filed</dt>,<dd key="name-date"><Dated date={event.indexedFilingDate}/></dd>];
          if(event.indexType==='GAZ1(A)')return [<dt key="gaz-label">First voluntary strike-off notice indexed</dt>,<dd key="gaz-date"><Dated date={event.indexedFilingDate}/></dd>];
          return [];
        })}
        <dt>Dissolved / final notice indexed</dt><dd><Dated date={old.ukRegister.dissolvedOn}/></dd>
      </dl>
      <p>This company number is separate from DIAGNOSTICA STAGO UK LTD (05335357). These register dates do not establish a physical site, operating history, or ownership.</p>
      <h4>Separate seller-reported dates</h4>
      <p>Trinity Biotech plc was the filer; SEC EDGAR hosts the filings. These statements do not verify an exact UK buyer or legal share-transfer date.</p>
      <dl><dt>Closing announcement</dt><dd><Dated date={old.sellerReportedContext.closingAnnouncementDate}/>. The seller said the deal had closed, without an exact legal closing date.</dd>
        <dt>Effective date reported for the product-line divestiture</dt><dd><Dated date={old.sellerReportedContext.productLineEffectiveDateReportedInJulyResults}/>, as reported in the revenue discussion published <Dated date={old.sellerReportedContext.julyResultsAnnouncementDate}/>.</dd>
        <dt>Separate annual-report tax-accounting transfer</dt><dd><Dated date={old.sellerReportedContext.taxItemTransferDateReportedInFY2010}/>. Not the exact legal closing date.</dd>
      </dl>
      <p>Only selected facts are reproduced. <a href={old.companiesHouseReuse} target="_blank" rel="noreferrer">Companies House reuse guidance (new tab)</a> · <a href={old.secReuse} target="_blank" rel="noreferrer">SEC EDGAR reuse guidance (new tab)</a>.</p>
      <ul>{old.officialLinks.map(source=><li key={source.fileName}>
        <a href={source.url} target="_blank" rel="noreferrer">{source.fileName==='history.html'?'Companies House filing history':auditLabels[source.fileName]} (new tab)</a> · {source.locator}
      </li>)}</ul>
    </article>:!view?<p className="empty">No selected UK register records match this search. This does not establish absence from the register.</p>:
      <article className="catalogue-reader" aria-labelledby="uk-register-company">
        <h3 id="uk-register-company">{view.companyOverview.registeredNameAsDisplayed}</h3>
        <dl>
          <dt>Register and issuer</dt><dd>{view.issuer}, United Kingdom</dd>
          <dt>Company number</dt><dd>{view.companyOverview.companyNumber}</dd>
          <dt>Company type in overview</dt><dd>{view.companyOverview.companyTypeAsDisplayed}</dd>
          <dt>Incorporated on</dt><dd><Dated date={view.companyOverview.incorporationDate}/>, as reported by the register overview.</dd>
          <dt>Incorporation filing row</dt><dd>{view.incorporationIndex.filingCategoryCode}, <Dated date={view.incorporationIndex.indexRowDate}/> (filing history, page 3).</dd>
          <dt>Incorporation certificate</dt><dd>PDF page {view.incorporationCertificate.physicalPage}, dated <Dated date={view.incorporationCertificate.certificateDate}/>. It names {view.incorporationCertificate.companyNameAsPrinted} as a {view.incorporationCertificate.companyType} and prints company number {view.incorporationCertificate.companyNumberAsPrinted} without the overview’s leading zero. The exact filing link and matching corporate details support the identity match.</dd>
          <dt>Industry classification (SIC)</dt><dd>{view.companyOverview.registeredSic.map(s=><span key={s.code}>{s.code} · {s.labelAsDisplayed}</span>)}. From the overview at capture, not from the 2005 filing or evidence of what the company does.</dd>
        </dl>
        <p>This evidence does not establish current legal standing, authorization or actual operations, or any parent, subsidiary, trading partner or physical site relationship.</p>
        <p>Selected register facts attributed to Companies House. Original materials are not reproduced. <a href={view.rights.publisherGuidance} target="_blank" rel="noreferrer">Companies House reuse guidance (new tab)</a>.</p>
        {view.provenance.map((source)=><details key={source.source}>
          <summary>Audit {auditLabels[source.source]}</summary>
          <dl><dt>Original record location</dt><dd>{source.locator}</dd>
             <dt>Two matching original captures (UTC)</dt><dd>{source.retrievalStartedUtc.map((stamp,i)=><span key={i}>{i?' and ':''}<Dated date={stamp}/></span>)}</dd>
             <dt>Original SHA-256</dt><dd><code>{source.sha256}</code></dd>
          </dl>
          <p><a href={source.url+(source.source==='filing.pdf'?'#page='+view.incorporationCertificate.physicalPage:'')} target="_blank" rel="noreferrer">Open original {auditLabels[source.source]} (new tab)</a></p>
        </details>)}
        {administrativeIndex&&<UkStagoAdministrativeDates index={administrativeIndex}/>}
        {controlStatus&&<UkStagoControlStatus status={controlStatus}/>}
      </article>)}
  </section>;
}
