import {useLayoutEffect,useRef} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import source from './us-stago-federal-awards.json' with {type:'json'};
import followon from './us-stago-federal-followon.json' with {type:'json'};
import activity from './us-stago-bpa-activity.json' with {type:'json'};

type FederalAward = Omit<(typeof source.awards)[number],'place'|'potentialEnd'|'recipientCity'|'parent'> & {parent:string|null;place:string|null;potentialEnd:string|null;recipientCity:string|null;capturedOn?:string;samNotice?:{solicitation:string;amountCents:number;source:string}};
const awards:FederalAward[]=[...source.awards,...followon,{...activity.award,capturedOn:activity.capturedOn}];
const activityByAgreement:Readonly<Record<string,readonly string[]|undefined>>=activity.activity;

const param='at-us-stago-award';
const normalize=(q:string)=>q.trim().normalize('NFKC').replace(/[.,]/g,'').replace(/\s+/g,' ').toLowerCase();
const exactCompany=new Set([source.recipient,source.recipientUEI,'United States federal awards'].map(normalize));
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=(cents:number)=>money.format(cents/100);
const kind=(value:string)=>value==='BPA CALL'?'Order under a blanket purchase agreement':value==='BPA'?'Blanket purchase agreement':'Delivery order';
const date=(iso:string)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(iso));

const hrefForUsIndex=(base:string,query:string|undefined)=>{
  const params=new URLSearchParams(query);
  params.set('country','US');
  params.delete(param);
  params.delete('at-org-procurement');
  return base+'?'+params.toString();
};

export function UsStagoFederalAwards({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const sectionHeading=useRef<HTMLHeadingElement>(null);
  const detailHeading=useRef<HTMLHeadingElement>(null);
  const prior=useRef('');
  const browseOpener=useRef<HTMLAnchorElement>(null);
  const browseTransition=useRef<{from:string;to:string;view:'announcement'|'index'}|null>(null);
  const openers=useRef(new Map<string,HTMLAnchorElement>());
  const q=normalize(route.q);
  const enabled=route.page==='organization'&&!route.record&&(!route.jurisdiction||route.jurisdiction==='US');
  const index=enabled&&((!q&&route.jurisdiction==='US')||exactCompany.has(q));
  const rows=enabled?awards.filter(r=>index||normalize(r.id)===q||(r.parent!==null&&normalize(r.parent)===q)):[];
  const [base,query]=hash.split('?',2);
  const values=new URLSearchParams(query).getAll(param);
  const selected=values.length===1?rows.find(r=>r.id===values[0]):undefined;
  const active=selected?.id??'';
  const linkedParent=selected&&awards.find(r=>r.id===selected.parent);
  const indexedChildren=selected&&activityByAgreement[selected.id];
  const announcement=enabled&&!route.jurisdiction&&!q;
  const browseHref=hrefForUsIndex(base,query);
  useLayoutEffect(()=>{
    const browse=browseTransition.current;
    if(active&&active!==prior.current)detailHeading.current?.focus();
    else if(!active&&prior.current)(openers.current.get(prior.current)??sectionHeading.current)?.focus();
    else if(browse&&index&&hash===browse.to&&browse.view==='announcement'){
      sectionHeading.current?.focus();
      browse.view='index';
    }else if(browse&&announcement&&hash===browse.from&&browse.view==='index'){
      browseOpener.current?.focus();
      browse.view='announcement';
    }
    prior.current=active;
  },[active,announcement,hash,index]);
  const href=(key?:string)=>{
    const params=new URLSearchParams(query);
    params.delete(param);
    if(key&&rows.some(r=>r.id===key))params.set(param,key);
    return base+(params.size?'?'+params.toString():'');
  };
  const detailHref=(key:string)=>{
    if(rows.some(r=>r.id===key))return href(key);
    const params=new URLSearchParams(query);
    params.set('q',key);
    params.delete(param);
    params.set(param,key);
    return base+'?'+params.toString();
  };
  if(announcement)return <aside className="org-procurement org-procurement-administrative" aria-label="U.S. federal procurement sources">
    <a ref={browseOpener} href={browseHref} onClick={event=>{
      if(event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.shiftKey)browseTransition.current={from:hash,to:browseHref,view:'announcement'};
    }}>Browse U.S. federal award records naming Diagnostica Stago</a>
  </aside>;
  if(!rows.length)return null;
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby="us-stago-awards">
    <h3 id="us-stago-awards" ref={sectionHeading} tabIndex={-1}>U.S. federal awards naming Diagnostica Stago</h3>
    <p>These are selected records that name {source.recipient} as the award recipient (UEI {source.recipientUEI}). They are separate from the main procurement chronology. Federal obligations are commitments, not payments.</p>
    {selected?<article className="org-procurement-detail" aria-labelledby="us-stago-award-detail">
      <a href={href()}>Return to U.S. award records</a>
      <h4 id="us-stago-award-detail" ref={detailHeading} tabIndex={-1}>{selected.id}</h4>
      <dl>
        <dt>Award type and parent agreement</dt><dd>{kind(selected.kind)} · {linkedParent?<a href={detailHref(linkedParent.id)}>{linkedParent.id}</a>:selected.parent??'No parent reported'}</dd>
        <dt>Awarding agency and office</dt><dd>{selected.agency} · {selected.office}</dd>
        <dt>Scope as reported</dt><dd>{selected.scope}</dd>
        <dt>{selected.id===activity.award.id?'Date signed as filed':'Award date'}</dt><dd><time dateTime={selected.signed}>{date(selected.signed)}</time></dd>
        <dt>Reported performance period</dt><dd><time dateTime={selected.start}>{date(selected.start)}</time> to <time dateTime={selected.end}>{date(selected.end)}</time></dd>
        {selected.potentialEnd&&selected.potentialEnd!==selected.end&&<><dt>Potential end date</dt><dd><time dateTime={selected.potentialEnd}>{date(selected.potentialEnd)}</time></dd></>}
        <dt>{selected.kind==='BPA'?'Funds committed directly on this agreement':'Funds committed to this award'}</dt><dd><strong>{usd(selected.obligationCents)}</strong></dd>
        <dt>{selected.kind==='BPA'?'USAspending base and all options value':'Potential award value including options'}</dt><dd>{usd(selected.allOptionsCents)}</dd>
        {selected.samNotice&&<><dt>SAM.gov award notice base and all options value</dt><dd>{usd(selected.samNotice.amountCents)} · <a href={selected.samNotice.source} target="_blank" rel="noreferrer">Notice {selected.samNotice.solicitation} (new tab)</a>. The sources report different values for this agreement. Neither figure is an obligation, and they are not added.</dd></>}
        {indexedChildren&&<><dt>Orders returned by USAspending</dt><dd>Checked <time dateTime={activity.capturedOn}>{date(activity.capturedOn)}</time>. {indexedChildren.length?<>{indexedChildren.length===1?'One order':'Orders'} returned: {indexedChildren.map((key,i)=><span key={key}>{i>0?', ':''}<a href={detailHref(key)}>{key}</a></span>)}. An order is separate from the agreement.</>:'No orders returned by the source. That does not establish that no orders occurred.'}</dd></>}
        <dt>Outlays in this source</dt><dd>Not reported</dd>
        <dt>Place of performance as filed</dt><dd>{selected.place?selected.place+(selected.place===selected.recipientCity?' (same city as the recipient address)':''):'Not reported'}. This does not verify a clinical site or installation.</dd>
        <dt>Recipient city as filed</dt><dd>{selected.recipientCity}</dd>
      </dl>
      <details>
        <summary>Funding actions on this award</summary>
        <ul>{selected.actions.map(a=><li key={a.mod}><time dateTime={a.date}>{date(a.date)}</time> · {a.mod==='0'?'Original action':a.mod} · {a.type??'No action type reported'} · {a.cents?usd(a.cents)+' committed':'No new funds committed'}</li>)}</ul>
        <p>These actions reconcile to the committed amount above. They are not separate awards or payments.</p>
      </details>
      <p><a href={selected.source} target="_blank" rel="noreferrer">USAspending award and transaction history (new tab)</a> · checked <time dateTime={selected.capturedOn??source.capturedOn}>{date(selected.capturedOn??source.capturedOn)}</time>.</p>
    </article>:<ul aria-label="U.S. federal award records">
      {rows.map(r=><li key={r.id}><a ref={node=>{if(node)openers.current.set(r.id,node);else openers.current.delete(r.id);}} href={href(r.id)}>{r.id}</a> · {r.agency} · {usd(r.obligationCents)} {r.kind==='BPA'?'committed directly on agreement':'committed'}</li>)}
    </ul>}
    <p>No delivery, payment, device model, import, shipment or operating site is established. These records do not change published counts or downloads.</p>
  </aside>;
}
