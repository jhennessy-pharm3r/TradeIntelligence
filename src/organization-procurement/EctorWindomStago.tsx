import type {Route} from '../model';
import data from './ector-windom-stago.json';

const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=(cents:number)=>money.format(cents/100);
const {ector,windom}=data;
const common=new Set(['sta compact max','stago sta compact max','stago compact max']);
const ectorTerms=new Set(['ector county','ector county hospital district','ector county stago']);
const windomTerms=new Set(['windom','windom area health','windom stago','sta compact max piercing']);
function Sources({sources}:{sources:{title:string;url:string;page:number}[]}){
  return <ul aria-label="Original source documents">{sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.title}, PDF page {s.page} (new tab)</a></li>)}</ul>;
}

export function EctorWindomStago({route,href}:{route:Route;href:(target:Route)=>string}){
  const isOrg=route.page==='organization';
  if((!isOrg&&route.page!=='products')||route.record||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
  const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
  const target=(page:'products'|'organization',query:string)=>href({...route,page,q:query,jurisdiction:'US'});
  const showEctor=q===ector.key||common.has(q)||(isOrg&&ectorTerms.has(q));
  const showWindom=q===windom.key||common.has(q)||((isOrg||q==='sta compact max piercing')&&windomTerms.has(q));
  if(isOrg&&!q&&route.jurisdiction==='US')return <p><a href={target('organization','STA Compact Max')}>Review STA Compact Max records from Ector County and Windom</a></p>;
  if(!showEctor&&!showWindom)return null;
  const cross=(key:string,label:string)=>isOrg?<a href={target('products',key)}>Review {label} in Product 360</a>:<a href={target('organization',key)}>Review {label} in Organization</a>;
  return <section className="ledger" aria-labelledby="ector-windom-stago">
    <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="ector-windom-stago">STA Compact Max: Ector County and Windom</h2>
    {showEctor&&<article className="catalogue-reader" aria-labelledby="ector-stago">
      <h3 id="ector-stago">Ector County: 2017 board approval</h3>
      <p>{ector.organization} approved the analyzer recommendation on <time dateTime={ector.date}>October 3, 2017</time>. The matching capital request specifies {ector.quantity} STA Compact Max analyzers for the core lab.</p>
      <dl><dt>Requested amount for the two analyzers</dt><dd>{usd(ector.analyzerCents)}</dd>
        <dt>Requested amount for their Cerner interface</dt><dd>{usd(ector.interfaceCents)}</dd>
        <dt>Total in the capital request</dt><dd>{usd(ector.totalCents)}</dd></dl>
      <p>The minutes record the approval, not the amount. The request and the vote describe one case. Neither verifies a signed contract, delivery, installation, payment or import.</p>
      <Sources sources={ector.sources}/><p>{cross(ector.key,'the Ector County record')}</p>
    </article>}
    {showWindom&&<article className="catalogue-reader" aria-labelledby="windom-stago">
      <h3 id="windom-stago">Windom: reported capital acquisition</h3>
      <p>{windom.organization} reports {usd(windom.lineCents)} under {windom.month} in its {windom.fiscalYear} capital-asset schedule for STA Compact Max Piercing, with Diagnostica Stago named as vendor.</p>
      <p>Three board packets repeat the same accounting line. They do not show three purchases or identify a quantity, catalogue number, payment, installation or import.</p>
      <Sources sources={windom.sources}/><p>{cross(windom.key,'the Windom record')}</p>
    </article>}
  </section>;
}
