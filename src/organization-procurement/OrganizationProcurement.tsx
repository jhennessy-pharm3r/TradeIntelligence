import {useLayoutEffect,useRef} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import {procurementAdministrativeRecords,procurementHref,procurementRows,procurementSelection,type ProcurementObservation} from './model';
import './procurement.css';

const tableDateLabels={
  'approved-order-line':'Order approved','consultation-publication':'Proposal','decision-announcement':'Decision',
  'public-award-signature':'Award signed','third-party-award-conclusion':'Award concluded','tender-intent-publication':'Tender intent',
} as const;
const nameFor:Record<string,string>={US:'United States',NZ:'New Zealand',FR:'France',EE:'Estonia',NL:'Netherlands'};

export function OrganizationProcurement({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const rows=procurementRows(route);
  const selected=procurementSelection(hash,rows);
  const administrative=procurementAdministrativeRecords(route);
  const direct=rows.filter(r=>r.group!=='excluded-from-stago-link'&&r.group!=='tender-intent-only');
  const intent=rows.find(r=>r.group==='tender-intent-only');
  const context=rows.filter(r=>r.group==='excluded-from-stago-link');
  const header=useRef<HTMLHeadingElement>(null);
  const evidenceHeading=useRef<HTMLHeadingElement>(null);
  const previous=useRef('');
  const openers=useRef(new Map<string,HTMLAnchorElement>());
  const setOpener=(key:string,node:HTMLAnchorElement|null)=>{
    if(node)openers.current.set(key,node);else openers.current.delete(key);
  };
  const key=selected?.eventKey??'';
  useLayoutEffect(()=>{
    if(key) evidenceHeading.current?.focus();
    else if(previous.current){
      const opener=openers.current.get(previous.current);
      if(opener)opener.focus();
      else if(document.activeElement===document.body)header.current?.focus();
    }
    previous.current=key;
  },[key]);
  const rowLink=(r:ProcurementObservation)=><a ref={node=>setOpener(r.eventKey,node)}
    href={procurementHref(hash,r.eventKey)}>{r.title}</a>;
  return <section className="org-procurement" aria-labelledby="org-procurement-title">
    <h3 id="org-procurement-title" ref={header} tabIndex={-1}>Public procurement chronology</h3>
    <p>Read who was named, in what role and on which date. An approved order, an award signature and a listing announcement are different evidence. None of these rows verifies a Trading Partner, delivery, shipment or current agreement.</p>
    {selected?<article className="org-procurement-detail" aria-labelledby="org-procurement-detail">
      <a href={procurementHref(hash)}>Return to procurement chronology</a>
      <h4 id="org-procurement-detail" ref={evidenceHeading} tabIndex={-1}>{selected.title}</h4>
      <p><strong>{selected.dateLabel}: </strong>{selected.date}{selected.date.includes('+')?' (source time-zone offset)':''} · {nameFor[selected.jurisdiction]} (evidence jurisdiction)</p>
      <dl>
        <dt>Roles as reported</dt><dd><ul>{selected.participants.map(x=><li key={x.role}>{x.label} <strong>· {x.role}</strong>{x.nativePartyKey&&<> · {selected.intent?'Notice party reference':'notice ID'} {x.nativePartyKey}</>}</li>)}</ul></dd>
        {selected.intent&&<>
          <dt>Notice type</dt><dd>{selected.intent.noticeType}</dd>
          <dt>Organisation identifier as filed</dt><dd>{selected.intent.identifierAsFiled} (BT-501)</dd>
          <dt>Official source retrieved</dt><dd>{selected.intent.retrievedOnUtc} UTC</dd>
        </>}
        <dt>Source and locator</dt><dd>{selected.publisher}. {selected.locator}.</dd>
        <dt>Other dates and boundaries</dt><dd>{selected.timing}</dd>
        <dt>Separate organization evidence</dt><dd>{selected.institution}</dd>
        <dt>What remains unverified</dt><dd>{selected.hold}</dd>
      </dl>
      {!selected.intent&&<a href={selected.witness.url} target="_blank" rel="noreferrer">Audit the publisher’s record (opens a new tab)</a>}
    </article>:<>
      <p role="status">{direct.length} dated {direct.length===1?'observation':'observations'} across {new Set(direct.map(r=>r.caseKey)).size} {new Set(direct.map(r=>r.caseKey)).size===1?'case':'cases'} in this view. Counts are not companies, agreements or completed transactions.</p>
      {direct.length?<table><caption>Dated public records naming a Stago organization</caption>
        <thead><tr><th scope="col">Date and type</th><th scope="col">Record and reported roles</th></tr></thead>
        <tbody>{direct.map(r=><tr key={r.eventKey}>
          <td><time dateTime={r.date}>{r.date}</time><small>{tableDateLabels[r.eventKey]}<br/>{nameFor[r.jurisdiction]}</small></td>
          <td>{rowLink(r)}<small>{r.participants.map(x=>x.label+' ('+x.role+')').join(' · ')}</small></td></tr>)}
        </tbody></table>:<p>No dated rows match in the main procurement chronology. Intent and third-party evidence are listed separately when available. This is not a search of all public procurement.</p>}
      {!!administrative.length&&<aside className="org-procurement-administrative" aria-labelledby="org-procurement-administrative">
        <h4 id="org-procurement-administrative" tabIndex={-1}>Separate administrative procurement evidence</h4>
        <p>These filed records are not counted in the chronology above.</p>
        {administrative.map(({record,sourceCode,attribution,licence})=><details
          key={JSON.stringify([route.jurisdiction,route.q,sourceCode,record.buyerIdAsFiled,record.contractIdAsFiled])}>
          <summary>{sourceCode} {record.contractIdAsFiled}: administrative fields</summary>
          <dl>
            <dt>Contract key as filed</dt><dd>{record.contractIdAsFiled}</dd>
            <dt>Buyer identifier as filed</dt><dd>{record.buyerIdAsFiled}</dd>
            <dt>Holder identifier in position 1 as filed</dt><dd>{record.holderPosition1SiretAsFiled}</dd>
            <dt>Holder identifier type as filed</dt><dd>{record.holderIdentifierTypeAsFiled}</dd>
            <dt>Notification receipt date as filed</dt><dd><time dateTime={record.noticeReceiptDateAsFiled}>{record.noticeReceiptDateAsFiled}</time></dd>
            <dt>Essential data publication date as filed</dt><dd><time dateTime={record.essentialDataPublicationDateAsFiled}>{record.essentialDataPublicationDateAsFiled}</time></dd>
          </dl>
          <p><strong>Source:</strong> {attribution}. {licence}.</p>
          <p>The holder field is not a sole-holder finding. Neither date establishes signature, purchase, delivery, payment, a site or ownership. For administrative evidence only, not prospecting or solicitation.</p>
        </details>)}
      </aside>}
      {intent&&<aside aria-labelledby="org-procurement-tender-intent">
        <h4 id="org-procurement-tender-intent">Separate tender intent evidence</h4>
        <p>{rowLink(intent)}. A {nameFor[intent.jurisdiction]} public notice names {intent.participants[0]?.label} as tenderer. It shows declared intent, not an award, and is not counted in the chronology above.</p>
      </aside>}
      {!!context.length&&<aside aria-labelledby="org-procurement-third-party">
        <h4 id="org-procurement-third-party">Separate third-party evidence</h4>
        <p>{rowLink(context[0])}. The award names Triolab Oy and a hospital; no Stago legal party is named. It does not contribute to the Stago-named chronology.</p>
      </aside>}
    </>}
  </section>;
}
