import {useLayoutEffect,useRef} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import evidence from '../../lanes/j-i-us-tcoag-prime-contracts/original-receipt-narrow.json' with {type:'json'};

const normalize=(value:string)=>value.trim().normalize('NFKC').toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ');
const recipientQueries=new Set([normalize(evidence.exactRecipient),normalize(evidence.recipientUei)]);
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=(cents:number)=>money.format(cents/100);
const calendar=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const dateLabel=(iso:string)=>calendar.format(new Date(iso+'T00:00:00Z'));

export function UsTcoagPrimeContracts({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const enabled=route.page==='organization'&&!route.record&&(!route.jurisdiction||route.jurisdiction==='US');
  const q=normalize(route.q);
  const index=(!q&&route.jurisdiction==='US')||recipientQueries.has(q);
  const rows=enabled?evidence.awards.filter(row=>index||normalize(row.id)===q):[];
  const view=rows.length?(index?'index':rows[0].id):'';
  const heading=useRef<HTMLHeadingElement>(null);
  const previous=useRef('');
  useLayoutEffect(()=>{
    if(view&&previous.current&&view!==previous.current)heading.current?.focus();
    previous.current=view;
  },[view]);
  if(!rows.length)return null;
  const sorted=rows.sort((a,b)=>a.signed.localeCompare(b.signed)||a.id.localeCompare(b.id));
  const link=(term:string)=>{
    const query=new URLSearchParams(hash.split('?',2)[1]);
    for(const key of ['at-org-procurement','at-us-stago-award','at-us-va-bridge'])query.delete(key);
    query.set('country','US');
    query.set('q',term);
    return '#/organization?'+query.toString();
  };
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby="us-tcoag-prime-contracts">
    <h3 id="us-tcoag-prime-contracts" ref={heading} tabIndex={-1}>Historical U.S. awards to Tcoag US Inc.</h3>
    <p>These federal records name Tcoag US Inc. ({evidence.recipientUei}) as the recipient. They are separate from awards to Diagnostica Stago Inc.</p>
    {index?<p>Four awards and {rows.reduce((n,row)=>n+row.actions,0)} funding actions in the reviewed USAspending search. {usd(rows.reduce((sum,row)=>sum+row.commitmentCents,0))} committed; the source does not report payments.</p>
      :<p><a href={link('Tcoag US Inc')}>See the four Tcoag US awards</a></p>}
    {sorted.map(row=><details key={row.id} open={!index}>
      <summary>{row.id} · {row.scope}</summary>
      <dl>
        <dt>Signed</dt><dd><time dateTime={row.signed}>{dateLabel(row.signed)}</time></dd>
        <dt>Awarding agency</dt><dd>{row.sourceAwardingAgency}</dd>
        <dt>Funding actions</dt><dd>{row.actions} · {usd(row.commitmentCents)} committed; amount paid not reported.</dd>
        <dt>Parent listed in the recipient record</dt><dd>{row.recipientParentField} ({row.recipientParentUeiField}). The listing does not establish ownership on the award date or today.</dd>
      </dl>
      {index&&<p><a href={link(row.id)}>Open award {row.id}</a></p>}
      <p><a href={row.source} target="_blank" rel="noreferrer">USAspending original award (new tab)</a></p>
    </details>)}
    <p>These awards do not identify a specific product model or establish delivery, active use, imports or operating sites.</p>
  </aside>;
}
