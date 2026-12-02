import {routeHref,type Route} from './model';
import {noticeScopes,scopedLotNotices} from './eof-invima-lot-notices';
import './eof-invima-lot-notices.css';

const DateValue=({date}:{date:string})=><time dateTime={date}>{date}</time>;

function AuditLink({name,url,sha256,page}:{name:string;url:string;sha256:string;page?:number}){
  return <li><a href={page?`${url}#page=${page}`:url} target="_blank" rel="noreferrer">Open {name} (new tab)</a>
    <br/>Capture SHA-256: <code>{sha256}</code></li>;
}

export function EofInvimaLotNotices({route}:{route:Route}){
  const view=scopedLotNotices(route);
  if(!view)return null;
  const {greece:g,colombia:c,sharedPrintedLot}=view;
  return <section className="ledger lot-notices" aria-labelledby="lot-notices-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE</p>
    <h2 id="lot-notices-title">Public regulatory notices</h2>
    <p>Browse a small set of dated issuer notices. Use the search field above to narrow these rows by notice number, printed label, lot, date, issuer, or named organization. These notices are separate from published finding totals and downloads.</p>
    <nav aria-label="Supporting notice jurisdiction" className="lot-notice-scopes">
      {noticeScopes.map(([code,label])=><a key={code} aria-current={code===route.jurisdiction?'page':undefined}
        href={routeHref({...route,jurisdiction:code})}>{label}</a>)}
    </nav>
    <div aria-live="polite">
      {!g&&!c?<p className="empty">No reviewed notices match this search and jurisdiction. This is not a check of other notices.</p>:
        <p>{g&&c?'Showing the reviewed notices from Greece and Colombia.':g?'Showing the reviewed notice from Greece.':'Showing the reviewed notice from Colombia.'} Originals checked on <DateValue date={view.retrievedOn}/>. These notices do not establish current status, shipments, or company affiliations.</p>}
    </div>
    {sharedPrintedLot&&<p className="catalogue-reader-limit"><strong>Same printed lot: {sharedPrintedLot}.</strong> The notices are different issuer actions with related, not identical, printed product labels. A shared lot string does not establish a single event or the same catalogue reference or variant.</p>}
    <div className="catalogue-reader-grid">
      {g&&<article className="catalogue-reader" aria-labelledby="eof-lot-title">
        <h3 id="eof-lot-title">Greece · EOF {g.actionType} {g.id}</h3>
        <dl>
          <dt>Issuer</dt><dd>{g.publisher}</dd>
          <dt>Decision date</dt><dd><DateValue date={g.decisionDate}/> · PDF page {g.pdf.physicalPage}</dd>
          <dt>Website posting date</dt><dd><DateValue date={g.postingDate}/> · EOF article publication field</dd>
          <dt>Printed product label</dt><dd>{g.printedLabel}</dd>
          <dt>Printed lot</dt><dd>{g.lot}</dd>
          <dt>Catalogue reference (REF)</dt><dd>Not shown in the checked decision</dd>
          <dt>Reported Greek distributor</dt><dd>{g.distributor} · as named in the decision for distribution on the Greek market</dd>
        </dl>
        <details><summary>Audit EOF sources</summary><ul>
          <AuditLink name="the EOF decision PDF" {...g.pdf} page={g.pdf.physicalPage}/>
          <AuditLink name="the EOF posting" {...g.posting}/>
        </ul></details>
      </article>}
      {c&&<article className="catalogue-reader" aria-labelledby="invima-lot-title">
        <h3 id="invima-lot-title">Colombia · INVIMA {c.actionType} {c.id}</h3>
        <dl>
          <dt>Issuer</dt><dd>{c.publisher}</dd>
          <dt>PDF issue date</dt><dd><DateValue date={c.pdfIssueDate}/> · PDF page {c.pdf.physicalPage}</dd>
          <dt>Website publication date</dt><dd><DateValue date={c.webPublicationDate}/> · INVIMA publication field</dd>
          <dt>Printed product label</dt><dd>{c.printedLabel}</dd>
          <dt>Printed lot</dt><dd>{c.lot}</dd>
          <dt>Catalogue reference (REF)</dt><dd>{c.ref} · printed on the Colombian alert only</dd>
          <dt>Importers named in the alert</dt><dd><ul>{c.importers.map(name=><li key={name}>{name}</li>)}</ul></dd>
          <dt>Statement attributed to those importers</dt><dd>{c.reportedMeaning} This is not independent evidence of whether it was marketed. See PDF pages {c.pdf.statementPages.join('–')} and the notice page.</dd>
        </dl>
        <details><summary>Audit INVIMA sources</summary><ul>
          <AuditLink name="the INVIMA alert PDF" {...c.pdf} page={c.pdf.physicalPage}/>
          <AuditLink name="the INVIMA notice page" {...c.posting}/>
        </ul></details>
      </article>}
    </div>
  </section>;
}
