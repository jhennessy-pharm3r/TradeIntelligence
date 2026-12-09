import {useAnalyticalHash} from '../analytics/AnalyticalTable';
import type {Route} from '../model';
import evidence from './us-stago-named-awards.json' with {type:'json'};

const norm=(s:string)=>s.trim().normalize('NFKC').toLowerCase().replace(/[-\u2011\u2013\s]+/g,' ')
  .replace(' analyzer with cap piercing',' with cap piercing');
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const date=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});

export function UsStagoNamedAwards({route}:{route:Route}){
  const hash=useAnalyticalHash();
  if(route.record||!['products','organization'].includes(route.page)||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
  const q=norm(route.q);
  if(!q)return null;
  const results=evidence.awards.filter(a=>norm(a.id)===q||a.namedModels.some(n=>norm(n)===q))
    .sort((a,b)=>b.awardDate.localeCompare(a.awardDate)||a.id.localeCompare(b.id));
  if(!results.length)return null;
  const id=route.page==='products'?'named-awards-product':'named-awards-organization';
  const cross=(target:'organization'|'products',query:string)=>{
    const params=new URLSearchParams();
    params.set('q',query);params.set('country','US');
    const geo=new URLSearchParams(hash.split('?',2)[1]).get('geo');
    if(geo)params.set('geo',geo);
    return '#/'+target+'?'+params.toString();
  };
  return <aside className="org-procurement org-procurement-administrative" aria-labelledby={id}>
    <h3 id={id}>U.S. awards that name this instrument</h3>
    <p>These award descriptions provide procurement context. Model wording is not a device identifier, confirmation of an installation or proof of a purchase quantity.</p>
    {results.map(a=><details key={a.id}>
      <summary>{a.id} · {a.context}</summary>
      <dl>
        <dt>Model wording as filed</dt><dd><ul>{a.namedModels.map(n=><li key={n}>{n}
          {route.page==='organization'&&<> · <a href={cross('products',n)}>See this wording in Product 360</a></>}
        </li>)}</ul></dd>
        <dt>Awarding agency</dt><dd>{a.agency}</dd>
        {a.namedFacility&&<>
          <dt>Facility named in the award description</dt><dd>{a.namedFacility.facility} · {a.namedFacility.unit}. The description names the lab supported by the award. It does not verify an installation, active use or a Stago site.</dd>
        </>}
        <dt>Signed</dt><dd><time dateTime={a.awardDate}>{date.format(new Date(a.awardDate+'T00:00:00Z'))}</time></dd>
        <dt>Committed to this award</dt><dd>{money.format(a.commitmentCents/100)}; a funding commitment, not an amount paid.</dd>
      </dl>
      {route.page==='products'&&<p><a href={cross('organization',a.id)}>Open this award in Organization</a></p>}
      <p><a href={a.source} target="_blank" rel="noreferrer">USAspending original award (new tab)</a></p>
    </details>)}
    <p>These records do not verify delivery, a shipment, an operating site or a match to a specific label or regulated material.</p>
  </aside>;
}
