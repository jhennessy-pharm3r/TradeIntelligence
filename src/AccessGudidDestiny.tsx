import {useState} from 'react';
import {routeHref,type Release,type Route} from './model';
import {udiRegister,udiRegisterScope,type RegisterRow} from './udi-equipment-register';
import {tcoagReagentLabelRows} from './udi-tcoag-reagent-register';
import {tcoagMalaysiaRouteFromUsLabel} from './my-tcoag-registration-scope';
import './udi-equipment-register.css';

function LabelRecord({view,route}:{view:RegisterRow;route:Route}){
  const malaysia=tcoagMalaysiaRouteFromUsLabel(route,view.identity);
  const titleId='supporting-label-'+view.identity.primaryDi;
  const keyUrl=view.access.keyUrl??view.publicRecordKeyProof?.url;
  return <article className="catalogue-reader" aria-labelledby={titleId}>
    <h3 id={titleId}>{view.identity.brand}{view.scopeLabel&&<> · {view.scopeLabel}</>}</h3>
    <dl>
      <dt>Primary DI</dt><dd>{view.identity.primaryDi}</dd>
      <dt>Issuing agency</dt><dd>{view.identity.issuingAgency}</dd>
      <dt>Public record key</dt><dd><code>{view.identity.publicDeviceRecordKey}</code></dd>
      <dt>Labeler name as filed</dt><dd>{view.identity.reportedLabeler}</dd>
      <dt>Version or model text as filed</dt><dd>{view.identity.versionModelNumber}</dd>
      <dt>Catalogue number</dt><dd>{view.identity.catalogNumber??'Explicitly null in the original record'}</dd>
      <dt>Device publication date</dt><dd><time dateTime={view.identity.devicePublishDate}>{view.identity.devicePublishDate}</time></dd>
      <dt>Public version</dt><dd>{view.identity.publicVersionNumber===null?'Date only in this release: ':`${view.identity.publicVersionNumber}, dated `}<time dateTime={view.identity.publicVersionDate}>{view.identity.publicVersionDate}</time></dd>
      <dt>Publisher</dt><dd>{view.publisher}</dd>
      {view.distribution&&<>
        <dt>U.S. distribution status as filed</dt><dd>{view.distribution.status}</dd>
        <dt>U.S. distribution end as filed</dt><dd>{view.distribution.end?<time dateTime={view.distribution.end}>{view.distribution.end}</time>:'Not stated'}</dd>
      </>}
    </dl>
    {view.scopeLabel?
      <p>The filed brand does not link this record to another label or show compatibility. The labeler is not a verified legal-entity match or manufacturer role. The model and catalogue fields are shown as filed, not as a SKU or cross-market identity. These dates do not show authorization, availability, or trade.</p>:
      <p>The labeler string is not a verified legal-entity match or manufacturer role. The model text and missing catalogue number do not establish a SKU, cross-market identity or compatibility. Source dates do not show authorization, current availability, or a shipment.</p>}
    {malaysia&&<p><a href={routeHref(malaysia)}>Compare model code {view.identity.versionModelNumber} in the Malaysian register</a>. This is a printed-code comparison, not a match of packages or registrations.</p>}
    {view.instrumentWitness&&<details>
      <summary>Why this label is included as instrument evidence</summary>
      <p>An FDA-hosted manufacturer report describes an instrument for this exact primary DI. This supports instrument scope only. It does not verify a manufacturer role for the AccessGUDID labeler or fill the AccessGUDID catalogue field.</p>
      <dl>
        <dt>Separate source locator</dt><dd>{view.instrumentWitness.locator}</dd>
        <dt>Separate source retrieved (UTC)</dt><dd><time dateTime={view.instrumentWitness.observedOn}>{view.instrumentWitness.observedOn}</time></dd>
        <dt>Separate source SHA-256</dt><dd><code>{view.instrumentWitness.sha256}</code></dd>
      </dl>
      <p><a href={view.instrumentWitness.url} target="_blank" rel="noreferrer">Optional FDA source (new tab)</a></p>
    </details>}
    {view.publishedClaimId&&<p><a data-finding-opener={'udi-register:'+view.publishedClaimId} href={routeHref({...route,q:view.identity.primaryDi,record:view.publishedClaimId})}>Open this existing published DI finding</a></p>}
    <details>
      <summary>Audit the original record</summary>
      <dl>
        <dt>Original locator</dt><dd>{view.access.locator}</dd>
        <dt>Retrieved on (UTC)</dt><dd><time dateTime={view.observedOn}>{view.observedOn}</time></dd>
        <dt>Original-byte check</dt><dd>{view.access.bytes===null?'Original returned by the primary DI selector is pinned in the published record.':`Both exact selectors returned the same ${view.access.bytes.toLocaleString('en-US')} bytes.`}</dd>
        <dt>Original SHA-256</dt><dd><code>{view.access.sha256}</code></dd>
        {view.publicRecordKeyProof&&<>
          <dt>Public record-key locator</dt><dd><code>{view.publicRecordKeyProof.locator}</code></dd>
          <dt>Separate source receipt</dt><dd>Both exact selectors returned the same {view.publicRecordKeyProof.bytes.toLocaleString('en-US')} bytes. The published finding still pins the primary DI capture.</dd>
        </>}
      </dl>
      <p><a href={view.access.diUrl} target="_blank" rel="noreferrer">Open original by primary DI (new tab)</a>{keyUrl&&<> · <a href={keyUrl} target="_blank" rel="noreferrer">Open original by public record key (new tab)</a></>}</p>
      <p>Selected public facts only. No original body or agency endorsement. <a href={view.termsUrl} target="_blank" rel="noreferrer">NLM terms (new tab)</a></p>
    </details>
  </article>;
}

export function AccessGudidDestiny({route,release}:{route:Route;release:Release}){
  const [filedLabeler,setFiledLabeler]=useState('');
  const {mode,rows,labelers,available}=udiRegister(release,route,filedLabeler);
  if(mode==='none')return null;
  const entry=mode==='entry';
  const reagents=tcoagReagentLabelRows(route,filedLabeler);
  return <section className="ledger udi-register" aria-labelledby="supporting-labels-title">
    <p className="kicker">PUBLIC SOURCE READER · U.S. DEVICE IDENTIFIERS</p>
    <h2 id="supporting-labels-title">AccessGUDID equipment and software labels</h2>
    <p>A selected register of exact published device identifier records. The labeler is the name filed in the source, not an inferred company match, manufacturing role, vendor or site.</p>
    <p><a href={routeHref({...route,jurisdiction:entry?'US':'',record:''})}>
      {entry?'View AccessGUDID label evidence':'Return to all evidence jurisdictions'}
    </a></p>
    <p>This application uses AccessGUDID data provided by the National Library of Medicine (NLM), part of the National Institutes of Health (NIH) within the U.S. Department of Health and Human Services (HHS). NLM is not responsible for and does not endorse this application. <a href="https://accessgudid.nlm.nih.gov/terms" target="_blank" rel="noreferrer">AccessGUDID Terms of Use (new tab)</a></p>
    {!entry&&available===0&&<p role="status">This register cannot reconcile its exact source records in the current release. No records are shown here.</p>}
    {!entry&&available>0&&<>
      <p>Search by exact DI or record key, or use the literal fields as filed. Supporting label records are separate from the canonical findings and their exports.</p>
      <label>Filter by labeler as filed
        <select value={filedLabeler} onChange={e=>setFiledLabeler(e.currentTarget.value)}>
          <option value="">All filed labelers</option>
          {labelers.map(labeler=><option key={labeler} value={labeler}>{labeler}</option>)}
        </select>
      </label>
      <p role="status">{rows.length} selected {rows.length===1?'label record':'label records'} in view</p>
      {!rows.length?(reagents.length?null:<p className="empty">No selected AccessGUDID records match this search. This is not evidence of absence from AccessGUDID.</p>):
        rows.length<=3?rows.map(row=><LabelRecord key={row.identity.primaryDi} view={row} route={route}/>):
        <ul className="udi-register-list" aria-label="Individual AccessGUDID label records">
          {rows.map(row=><li key={row.identity.primaryDi}><details data-restore-finding-disclosure={row.publishedClaimId?'':undefined}>
            <summary>{row.identity.brand} · {row.identity.primaryDi} · {row.identity.reportedLabeler}</summary>
            <LabelRecord view={row} route={route}/>
          </details></li>)}
        </ul>}
      {!!reagents.length&&<section aria-labelledby="tcoag-reagent-labels">
        <h3 id="tcoag-reagent-labels">Tcoag reagent label records</h3>
        <p>These {reagents.length} selected labels are separate from the equipment and software count. A distribution end date is reported for the exact U.S. label only, not a worldwide withdrawal.</p>
        <p>Source: public data from the National Library of Medicine (NLM), part of NIH and the U.S. Department of Health and Human Services. NLM does not endorse or take responsibility for this product.</p>
        {route.q.trim()&&reagents.length<=3?reagents.map(row=><LabelRecord key={row.identity.primaryDi} view={row} route={route}/>)
        :<details><summary>Browse {reagents.length} Tcoag reagent labels</summary>
          {reagents.map(row=><details key={row.identity.primaryDi} className="catalogue-reader">
            <summary>{row.identity.brand} · {row.identity.primaryDi}</summary>
            <LabelRecord view={row} route={route}/>
          </details>)}
        </details>}
      </section>}
      <details>
        <summary>Read the checked scope and gaps</summary>
        <p>{udiRegisterScope.admitted} reviewed label records in a frozen {udiRegisterScope.discoveryPairs}-record discovery list, including one instrument label corroborated by exact DI. {udiRegisterScope.scopeUnresolved} {udiRegisterScope.scopeUnresolved===1?'lead remains':'leads remain'} held; {udiRegisterScope.previouslyExcluded} were previously excluded; {udiRegisterScope.operatorOnly} were screened by the operator only and lack independent verification; {udiRegisterScope.unassessed} were not assessed for publication. This is not a product count or a complete portfolio.</p>
        <p>Device publication, public version and capture dates are separate. A record does not establish authorization, availability, product equivalence, a shipment or material content.</p>
      </details>
    </>}
  </section>;
}
