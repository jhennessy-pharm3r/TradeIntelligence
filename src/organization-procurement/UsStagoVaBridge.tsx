import {useLayoutEffect,useRef} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import evidence from './us-stago-va-bridge.json' with {type:'json'};

const param='at-us-va-bridge';
const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const shortDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const usd=(cents:number)=>dollars.format(cents/100);
const when=(value:string)=>shortDate.format(new Date(value+'T00:00:00Z'));
const parent=evidence.parent;
const name='VA six-month coagulation agreement';
const lower=(value:string)=>value.trim().toLowerCase();

export function UsStagoVaBridge({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const heading=useRef<HTMLHeadingElement>(null);
  const opener=useRef<HTMLAnchorElement>(null);
  const oldSelection=useRef<string>('');
  const orderOpeners=useRef(new Map<string,HTMLAnchorElement>());
  const q=lower(route.q);
  const available=route.page==='organization'&&!route.record&&(!route.jurisdiction||route.jurisdiction==='US');
  const requestedOrder=evidence.orders.find(row=>lower(row.id)===q);
  const requestedParent=lower(parent.id)===q;
  const general=!q&&route.jurisdiction==='US';
  const routeScoped=available&&(general||requestedParent||!!requestedOrder);
  const [base,query]=hash.split('?',2);
  const selectedValues=new URLSearchParams(query).getAll(param);
  const selectable=requestedOrder?[requestedOrder.id]:[parent.id,...evidence.orders.map(r=>r.id)];
  const selected=routeScoped&&(selectedValues.length===1
    ?selectable.includes(selectedValues[0])?selectedValues[0]:''
    :selectedValues.length>1?'':requestedOrder?.id??(requestedParent?parent.id:''))||'';
  const showParent=selected===parent.id;
  const order=evidence.orders.find(row=>row.id===selected);
  useLayoutEffect(()=>{
    const previous=oldSelection.current;
    if(previous!==selected){
      if(!selected)opener.current?.focus();
      else if(showParent&&previous&&previous!==parent.id)(orderOpeners.current.get(previous)??heading.current)?.focus();
      else heading.current?.focus();
    }
    oldSelection.current=selected;
  },[selected,showParent]);
  const href=(id?:string)=>{
    const params=new URLSearchParams(query);
    params.delete(param);
    if(id&&selectable.includes(id))params.set(param,id);
    else if(!id&&(requestedParent||requestedOrder)){
      params.delete('q');
      if(!route.jurisdiction)params.set('country','US');
    }
    return base+(params.size?'?'+params.toString():'');
  };
  if(!routeScoped)return null;
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby="va-bridge-title">
    <h3 id="va-bridge-title">{name}: one agreement, nine orders</h3>
    <p>The nine orders belong to one parent agreement. The figures are funding commitments, not payments.</p>
    {showParent?<article className="org-procurement-detail" aria-labelledby="va-bridge-parent">
      <a href={href()}>Return to VA agreement summary</a>
      <h4 id="va-bridge-parent" ref={heading} tabIndex={-1}>VA agreement {parent.id}</h4>
      <p>Signed <time dateTime={parent.signed}>{when(parent.signed)}</time>. Its nine orders report a December 1, 2026 to May 31, 2027 performance period.</p>
      <dl>
        <dt>Committed on the parent agreement itself</dt><dd>{usd(parent.obligationCents)}</dd>
        <dt>Potential value reported for the parent agreement</dt><dd>{usd(parent.potentialCents)}</dd>
        <dt>Committed on the nine orders</dt><dd><strong>{usd(evidence.orderObligationCents)}</strong></dd>
      </dl>
      <p>The nine order commitments are {usd(evidence.differenceCents)} higher than the parent’s reported potential value. The records do not explain the difference. Do not add these amounts or treat the parent’s potential value as a verified spending limit.</p>
      <ul aria-label="Nine orders under the VA agreement">{evidence.orders.map(r=><li key={r.id}>
        <a ref={node=>{if(node)orderOpeners.current.set(r.id,node);else orderOpeners.current.delete(r.id);}} href={href(r.id)}>{r.id}</a> · {r.label} · {usd(r.commitmentCents)} committed
      </li>)}</ul>
      <p><a href={parent.profile} target="_blank" rel="noreferrer">USAspending parent agreement and related awards (new tab)</a></p>
    </article>:order?<article className="org-procurement-detail" aria-labelledby="va-bridge-order">
      <a href={requestedOrder?href():href(parent.id)}>{requestedOrder?'Return to U.S. federal evidence':'Return to the nine orders'}</a>
      <h4 id="va-bridge-order" ref={heading} tabIndex={-1}>VA order {order.id}</h4>
      <p>{order.label} order under {parent.id}. Signed <time dateTime={order.signed}>{when(order.signed)}</time>. The reported performance period is <time dateTime={order.start}>{when(order.start)}</time> to <time dateTime={order.end}>{when(order.end)}</time>.</p>
      <p><strong>{usd(order.commitmentCents)} committed.</strong> Outlays were not reported. Place of performance as filed: {order.filedCity.city}, {order.filedCity.state}. This does not verify an operating or installation site.</p>
      {order.id==='36C24427N0240'&&<p>This is separate from Lebanon award 36C24426N0469. The source does not establish that this order replaced the earlier award.</p>}
      <p><a href={order.profile} target="_blank" rel="noreferrer">USAspending original order and transaction history (new tab)</a></p>
    </article>:<p><a ref={opener} href={href(parent.id)}>Read the agreement and nine orders</a> · USAspending checked <time dateTime={evidence.capturedOn}>{when(evidence.capturedOn)}</time>.</p>}
    <p>These records do not identify the analyzer model or verify orders delivered, payment, trade, shipment or installation.</p>
  </aside>;
}
