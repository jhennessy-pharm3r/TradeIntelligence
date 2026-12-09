import {useLayoutEffect,useRef} from 'react';
import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import evidence from '../../lanes/j-i-us-hemosonics-prime-contracts/original-receipt-narrow.json' with {type:'json'};

const norm=(v:string)=>v.trim().normalize('NFKC').toLowerCase().replace(/[.,]/g,'').replace(/\s+/g,' ');
const recipients=new Set([evidence.recipient,evidence.recipientUei].map(norm));
const compare=(a:string,b:string)=>a.localeCompare(b);
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const calendar=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const newAwards=evidence.awards.filter(a=>!a.alreadyPublished);
const canonical=evidence.awards.find(a=>a.alreadyPublished)!;

export function HemoSonicsFederalAwards({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const org=route.page==='organization';
  const enabled=(org||route.page==='products')&&!route.record&&(!route.jurisdiction||route.jurisdiction==='US');
  const q=norm(route.q);
  const company=enabled&&org&&recipients.has(q);
  const rows=enabled&&q?newAwards.filter(a=>company||
    (org&&norm(a.id)===q)||a.printedInstrumentWording.some(w=>norm(w)===q)):[];
  const detail=org&&rows.length===1&&norm(rows[0].id)===q;
  const browse=enabled&&org&&!q&&route.jurisdiction==='US';
  const state=rows.length?(detail?'award':'list'):(browse?'browse':'');
  const prev=useRef('');
  const heading=useRef<HTMLHeadingElement>(null);
  const browseLink=useRef<HTMLAnchorElement>(null);
  useLayoutEffect(()=>{
    if(state&&prev.current&&prev.current!==state){
      (state==='browse'?browseLink.current:heading.current)?.focus();
    }
    prev.current=state;
  },[state]);
  const id=org?'hemosonics-federal-organization':'hemosonics-federal-products';
  function link(term:string){
    const params=new URLSearchParams(hash.split('?',2)[1]);
    for(const key of ['at-org-procurement','at-us-stago-award','at-us-va-bridge'])params.delete(key);
    params.set('q',term);
    params.set('country','US');
    return '#/organization?'+params.toString();
  }
  if(!rows.length){
    if(!browse)return null;
    return <aside className="org-procurement org-procurement-administrative" aria-label="HemoSonics federal procurement sources">
      <a ref={browseLink} href={link(evidence.recipient)}>Browse federal awards to HemoSonics LLC</a>
    </aside>;
  }
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby={id}>
    <h3 id={id} tabIndex={-1} ref={heading}>U.S. federal awards naming HemoSonics LLC</h3>
    <p>The original award records name HemoSonics LLC ({evidence.recipientUei}) as the recipient. Procurement wording does not establish a catalogue match, installation, shipment or amount paid.</p>
    {company&&<p>Seven additional awards are shown below. <a href={link(canonical.id)} data-finding-opener="hemosonics:reviewed-va-award" data-finding-destination="va-quantra-award-title">Open the previously reviewed VA award {canonical.id}</a>. Three other search entries are not shown because not all original records could be verified.</p>}
    {detail&&<p><a href={link(evidence.recipient)}>Back to the HemoSonics federal award list</a></p>}
    {rows.sort((a,b)=>compare(b.signed,a.signed)||compare(a.id,b.id)).map(a=><details open={detail} key={a.id}>
      <summary>{a.id} · {a.scope}</summary>
      <dl>
        <dt>Awarding agency</dt><dd>{a.agency}</dd>
        <dt>Signed</dt><dd><time dateTime={a.signed}>{calendar.format(new Date(a.signed+'T00:00:00Z'))}</time></dd>
        <dt>Instrument wording as filed</dt><dd>{a.printedInstrumentWording.length?a.printedInstrumentWording.join(', '):'No specific instrument wording shown'}</dd>
        <dt>Funding actions</dt><dd>{a.actions} · {money.format(a.commitmentCents/100)} committed; amount paid not reported.</dd>
        {a.recipientParentUeiField!==evidence.recipientUei&&<><dt>Separate recipient-parent field</dt><dd>{a.recipientParentUeiField}, not the award recipient identifier. This is not evidence of legal ownership.</dd></>}
      </dl>
      {!detail&&<p><a href={link(a.id)}>Open award {a.id} in Organization</a></p>}
      <p><a href={a.source} target="_blank" rel="noreferrer">USAspending original award (new tab)</a></p>
    </details>)}
  </aside>;
}
