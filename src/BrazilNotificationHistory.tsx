import type {Route} from './model';
import {routeHref} from './model';
import {anvisaNotificationHistory as audit,selectBrazilNotificationHistory as select} from './brazil-anvisa-notification-history';

const date=(value:string)=>new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
export function BrazilNotificationHistory({route,href=routeHref}:{route:Route;href?:(route:Route)=>string}){
  const rows=select(route);
  if(!rows.length)return null;
  const other=route.page==='products'?'regulation':'products';
  return <section className="ledger" aria-labelledby="br-notification-history">
    <p className="kicker">BRAZIL · HISTORICAL REGULATORY DECISIONS</p>
    <h2 id="br-notification-history">Brazilian regulatory cancellation history</h2>
    <p>These four {audit.holder} IDs are outside the dated holder snapshot. The decisions do not establish recalls, current availability or shipments.</p>
    {rows.map(r=>{
      const decision=audit.decisions[r.kind];
      return <article key={r.id} aria-labelledby={'br-historical-'+r.id}>
        <h3 id={'br-historical-'+r.id} tabIndex={-1}>{r.label} · {r.id}</h3>
        <p>Holder: {audit.holder} ({audit.holderId}). Process {r.process}. Decision {decision.name}, issued <time dateTime={decision.issued}>{date(decision.issued)}</time> and effective <time dateTime={decision.effective}>{date(decision.effective)}</time>.</p>
        {r.kind==='maintenance'?<p>Anvisa removed the notification under a rule change for products used only to service or maintain diagnostic instruments. Anvisa said the batch did not concern quality problems.</p>
          :<p>Anvisa canceled this entry at the company’s request (petition {r.petition}). The decision does not say why, or whether the original entry was a registration or a notification.</p>}
        {r.id==='81457600033'&&<p>The same decision lists {audit.relatedSeparate.holder} separately for a similarly named product under ID {audit.relatedSeparate.id}. This does not establish a transfer.</p>}
        <details className="catalogue-reader"><summary>Official decision and scope</summary>
          <p><a href={decision.href} target="_blank" rel="noreferrer">Open AnvisaLegis decision (new tab)</a>{decision.background&&<> · <a href={decision.background} target="_blank" rel="noreferrer">Open Anvisa’s explanation (new tab)</a></>}</p>
          <p>Anvisa’s legislation portal provides these copies. The original Gazette page was not independently verified.</p>
        </details>
        <p><a href={href({...route,page:other,q:r.id})}>{other==='regulation'?'See this decision in Regulatory Exposure':'See this decision in Product 360'}</a></p>
      </article>;
    })}
  </section>;
}
