import type {Route} from './model';
import {selectSthemoContexts} from './organization-procurement/sthemo-funding-and-framework';

const dollars=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
export function SthemoFundingAndFramework({route}:{route:Route}){
 const cases=selectSthemoContexts(route);
 if(!cases.length)return null;
 return <section className="ledger" aria-labelledby="sthemo-context-title">
  <p className="kicker">STHEMO 301 · SUPPORTING EVIDENCE</p>
  <h2 id="sthemo-context-title">sthemO 301 research and purchasing records</h2>
  <p>Research funding and a purchasing framework describe different relationships. Neither is an individual analyzer purchase, delivery or import.</p>
  <div className="catalogue-reader">
   {cases.map(c=><article key={c.id} aria-label={c.kind==='research-award'?'Duke award '+c.id:'UniHA Lot 6'}>
    <h3>{c.kind==='research-award'?'Duke research award '+c.id:'UniHA framework '+c.id+' · Lot '+c.lot}</h3>
    <p>{c.kind==='research-award'?'Project period':'Framework period'}: <time dateTime={c.period[0]}>{c.period[0]}</time> to <time dateTime={c.period[1]}>{c.period[1]}</time>.</p>
    {c.kind==='research-award'?<>
     <p>Duke Medicine/Hematology administers {c.label}. Duke names <strong>{c.awarder}</strong> as awarder and announced <strong>USD {dollars.format(c.announcedUsd)}</strong> in total funding.</p>
     <p>The announcement does not verify payment or link the award to a hospital purchase, a protocol or routine use.</p>
    </>:<>
     <p>Lot {c.lot} lists <strong>{c.holder}</strong> as framework holder and {c.label} as the offered analyzer.</p>
     <p>No named hospital order, unit count, price paid or delivery is shown. Lot 1 covers other models and is not counted here.</p>
    </>}
    <details><summary>{c.kind==='research-award'?'Original award sources':'Original framework sources'}</summary><ul>
     <li><a href={c.original} target="_blank" rel="noreferrer">{c.kind==='research-award'?'Duke grant '+c.id:'UniHA market '+c.id}</a></li>
     <li><a href={c.support} target="_blank" rel="noreferrer">{c.kind==='research-award'?'Duke funding announcement':'UniHA lot sheet, page 2'}</a></li>
    </ul></details>
   </article>)}
  </div>
  <p>These records do not resolve the catalogue-reference discrepancy or change published counts and downloads.</p>
 </section>;
}
