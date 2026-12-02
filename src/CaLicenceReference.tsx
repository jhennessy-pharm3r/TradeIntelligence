import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {routeHref,type Route} from './model';
import {caLicenceReferenceMode,caLicenceReferenceTitle,getCaLicenceReference} from './ca-licence-reference';
import {useMdallLicenceReferenceReturn} from './MdallLicenceBridge';
import {CaMdelDateEvidence} from './CaMdelDateEvidence';

const labels={'device-record':'Medical device licence listing (MDALL)',
  'establishment-record':'Medical device establishment licence listing (MDEL)'} as const;
const DateValue=({day}:{day:string})=><time dateTime={day}>{day}</time>;

export function CaLicenceReference({route}:{route:Route}){
  const mode=caLicenceReferenceMode(route);
  const display=getCaLicenceReference(route);
  const href=routeHref(route);
  const title=useRef<HTMLHeadingElement>(null), opener=useRef<HTMLAnchorElement>(null);
  const productReturn=useMdallLicenceReferenceReturn(title);
  const step=useRef<{from:string;to:string;entered:boolean}|null>(null);
  useLayoutEffect(()=>{
    const saved=step.current;
    if(!saved)return;
    if(href===saved.to&&mode==='reference'){
      title.current?.focus();saved.entered=true;
    }else if(href===saved.from&&mode==='entry'){
      if(saved.entered)opener.current?.focus();
      saved.entered=false;
    }else step.current=null;
  },[href,mode]);
  if(mode==='none')return null;
  const target=routeHref({...route,jurisdiction:'CA'});
  const remember=(event:MouseEvent<HTMLAnchorElement>)=>{
    if(event.defaultPrevented||event.button!==0||event.altKey||event.shiftKey||event.metaKey||event.ctrlKey)return;
    step.current={from:href,to:target,entered:false};
  };
  return <section className="ledger" aria-labelledby="ca-licence-reference-title">
    <p className="kicker">CANADIAN ADMINISTRATIVE REFERENCE · NOT A COMPANY ASSESSMENT</p>
    <h2 id="ca-licence-reference-title" ref={title} tabIndex={mode==='reference'?-1:undefined}>{caLicenceReferenceTitle}</h2>
    {mode==='entry'&&<>
      <p>Health Canada publishes different evidence for devices and for establishments. One record cannot stand in for the other.</p>
      <p><a ref={opener} href={target} onClick={remember}>Read the Canadian licence record reference</a></p>
    </>}
    {display&&<>
      <p>These reference sources explain what each kind of record describes. An archived entry is historical evidence, not a current-status check. A past record, identifier, or empty search does not establish a device’s or establishment’s status today.</p>
      <dl style={{gridTemplateColumns:'minmax(0,1fr)',rowGap:'.7rem'}}>{display.scope.map(row=>{
        const name=labels[row.recordKind as keyof typeof labels];
        return <div key={row.recordKind}>
          <dt>{name}</dt><dd>{row.supports} <strong>Does not establish:</strong> {row.doesNotSupport}</dd>
        </div>;
      })}</dl>
      <p><strong>Justice Laws:</strong> {display.consolidation.authority}. The reviewed consolidation was current to <DateValue day={display.consolidation.currentTo}/>,
        last amended <DateValue day={display.consolidation.lastAmended}/>, and the page was modified <DateValue day={display.consolidation.pageModified}/>.</p>
      <p><strong>Health Canada:</strong> The MDALL overview displays page date <DateValue day={display.guidance.mdallPageDetailsDate}/>.
        The MDEL listing’s page metadata shows <DateValue day={display.guidance.mdelStructuredPageModified}/>.
        The sources were captured <DateValue day={display.captureDateUtc}/> UTC. These are source and capture dates, not effective dates or licence-validity intervals.</p>
      <p>No individual licence, product or company was evaluated. This reference gives no applicability, import permission, authorization, site-activity or compliance determination. It is outside canonical findings, source counts and exports.</p>
      <details className="catalogue-reader">
        <summary>Canadian source evidence and reuse</summary>
        <p>Government of Canada sources. Only project-written factual summaries and audit links are displayed; no original text or records are redistributed.</p>
        <ul>{display.audit.map(s=><li key={s.key}>
          <p>{s.publisher} · {s.locator}</p>
          <p>Original HTML SHA-256: <code style={{overflowWrap:'anywhere'}}>{s.sha256}</code></p>
          <p><a href={s.url} target="_blank" rel="noreferrer">Open {s.locator} (new tab)</a></p>
        </li>)}</ul>
        <p><a href={display.rightsLinks.federalLaw} target="_blank" rel="noreferrer">Federal law reproduction terms (new tab)</a>
          {' · '}<a href={display.rightsLinks.guidance} target="_blank" rel="noreferrer">Canada.ca content terms (new tab)</a></p>
      </details>
      {productReturn&&<p><a href={productReturn.href} onClick={productReturn.goBack} rel="noreferrer">Back to the Health Canada licence–device evidence</a></p>}
      <p><a href={routeHref({...route,jurisdiction:''})}>Return to all evidence jurisdictions</a></p>
      <CaMdelDateEvidence key={href}/>
    </>}
  </section>;
}
