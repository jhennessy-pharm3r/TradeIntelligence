import type {Route} from './model';
import {quantraJapanNotifications as d,quantraJapanSources as source,selectQuantraJapanNotifications} from './quantra-japan-notifications';

const originalNames={analyzer:'Heiwa Bussan',qstat:'PMDA',qplus:'PMDA'} as const;
const cardLabels={analyzer:'analyzer',qstat:'QStat',qplus:'QPlus'} as const;
export function QuantraJapanNotifications({route}:{route:Route}){
 const cards=selectQuantraJapanNotifications(route);
 if(!cards.length)return null;
 return <section className="ledger" aria-labelledby="quantra-jp-notification-title">
  <p className="kicker">JAPAN · SUPPORTING PRODUCT EVIDENCE</p>
  <h2 id="quantra-jp-notification-title">Quantra device notifications in Japan</h2>
  <p>The analyzer and two cartridges have distinct notification numbers in public inserts. The model and cartridge codes come from Heiwa Bussan’s specifications. June 2026 is the revision month, not a new approval, first-sale date, or customs record.</p>
  <p>{cards.length===1?'The insert names':'All three inserts name'} {d.analyzer.localRole} for the local manufacturing-and-marketing role and {d.analyzer.manufacturer} as manufacturer. Neither role identifies a customs importer.</p>
  <div className="catalogue-reader">
  {cards.map(key=><article key={key} aria-label={d[key].name}>
   <h3>{d[key].name}</h3>
   <p>Notification <strong>{d[key].number}</strong>. {key==='analyzer'?'Model':'Cartridge reference'} <strong>{d[key].reference}</strong>. Insert edition {d[key].edition}, revised <time dateTime={d.revisionMonth}>June 2026</time>.</p>
   {key==='analyzer'?<p>The analyzer insert cites QPlus {d.qplus.number} and QStat {d.qstat.number} separately. Compatibility is not proof of purchase, installation or use together.</p>:<p>The insert cites the companion analyzer separately as {d.analyzer.number}. It does not identify a recalled lot or the cartridges used in any study.</p>}
   <details><summary>Original {cardLabels[key]} insert and product specifications</summary><ul>
    <li><a href={source[`${key}Identifier` as const]} target="_blank" rel="noreferrer">{originalNames[key]} page 1: notification and companion devices</a></li>
    <li><a href={source[`${key}Roles` as const]} target="_blank" rel="noreferrer">{originalNames[key]} page 2: local entity and manufacturer</a></li>
    <li><a href={source.specifications} target="_blank" rel="noreferrer">Heiwa Bussan · product specifications</a></li>
   </ul></details>
  </article>)}
  </div>
  <p>Supporting evidence only. No trade, product counts or downloads change.</p>
 </section>;
}
