import type {Route} from './model';
import {quantraUnihaHolder,selectQuantraUnihaFrameworks} from './quantra-uniha-frameworks';

const dates=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const renderDate=(v:string)=>dates.format(new Date(v+'T00:00:00Z'));

export function QuantraUnihaFrameworks({route}:{route:Route}){
 const frameworks=selectQuantraUnihaFrameworks(route);
 if(!frameworks.length)return null;
 return <section className="ledger" aria-labelledby="quantra-uniha-framework-title">
  <p className="kicker">FRANCE · SUPPORTING PROCUREMENT EVIDENCE</p>
  <h2 id="quantra-uniha-framework-title">UniHA frameworks for Quantra</h2>
  <p>These central purchasing frameworks show what eligible hospitals could order. They do not show a Réunion hospital order, delivery, price paid or any link to the four analyzers reported in its program.</p>
  <div className="catalogue-reader">
  {frameworks.map(f=><article key={f.id} aria-label={f.title}>
   <h3>{f.title}</h3>
   <p>UniHA {f.id}, market #{f.market}{f.kind==='analyzer'?' · Lot '+f.lot:''}. Holder: <strong>{quantraUnihaHolder}</strong>.</p>
   <p>Period listed by UniHA: <time dateTime={f.start}>{renderDate(f.start)}</time> to <time dateTime={f.end}>{renderDate(f.end)}</time>.</p>
   {f.kind==='analyzer'?
    <p>UniHA names hospital staff from Réunion among those who helped develop the framework. Lot 22 offers Quantra; Lot 15 lists a different product.</p>:
    <p>This separate framework covers consumables, reagents and maintenance. UniHA points to M_2792 for the analyzer. The sheet describes an initial year and three renewal options, not individual renewal notices.</p>}
   <details><summary>Original sources: {f.id}</summary><ul>
    <li><a href={f.issuer} target="_blank" rel="noreferrer">UniHA market page and listed period</a></li>
    {f.kind==='analyzer'?<>
     <li><a href={f.sheet+'#page=1'} target="_blank" rel="noreferrer">Equipment sheet page 1: hospital contributors</a></li>
     <li><a href={f.sheet+'#page=2'} target="_blank" rel="noreferrer">Equipment sheet page 2: Stago BioCare and Lot 22</a></li>
    </>:<li><a href={f.sheet+'#page=1'} target="_blank" rel="noreferrer">Support sheet page 1: scope and link to M_2792</a></li>}
   </ul></details>
  </article>)}
  </div>
  <p>Supporting evidence only. Published counts and downloads are unchanged.</p>
 </section>;
}
