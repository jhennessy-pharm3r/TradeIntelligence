import type {Route} from './model';
import {quantraJapanNotifications as d,quantraJapanSources as source,selectQuantraJapanNotifications} from './quantra-japan-notifications';

export function QuantraJapanNotifications({route}:{route:Route}){
 const cards=selectQuantraJapanNotifications(route);
 if(!cards.length)return null;
 return <section className="ledger" aria-labelledby="quantra-jp-notification-title">
  <p className="kicker">JAPAN · SUPPORTING PRODUCT EVIDENCE</p>
  <h2 id="quantra-jp-notification-title">Quantra cartridge notifications in Japan</h2>
  <p>These are separate device notification numbers printed in public inserts. June 2026 is the revision month, not a new approval, first-sale date, or customs record.</p>
  <div className="catalogue-reader">
  {cards.map(key=><article key={key} aria-label={d[key].name}>
   <h3>{d[key].name}</h3>
   <p>Notification <strong>{d[key].number}</strong>. Insert edition {d[key].edition}, revised <time dateTime={d.revisionMonth}>June 2026</time>.</p>
   {key==='qstat'?<>
    <p>The insert names {d.qstat.localRole} for the local manufacturing-and-marketing role and {d.qstat.manufacturer} as manufacturer. The companion analyzer is cited separately as {d.analyzerCited}.</p>
    <p>These are distinct roles, not a shipment or customs importer. This notice does not identify a cartridge lot or the cartridges used in any study.</p>
    <details><summary>Original QStat insert</summary><ul>
     <li><a href={source.qstatIdentifier} target="_blank" rel="noreferrer">PMDA page 1: QStat and companion analyzer notifications</a></li>
     <li><a href={source.qstatRoles} target="_blank" rel="noreferrer">PMDA page 2: local entity and manufacturer</a></li>
    </ul></details>
   </>:<>
    <p>QPlus has a different notification from QStat. This insert is not the 2021 QPlus lot recall and does not identify a recalled lot.</p>
    <details><summary>Original QPlus insert</summary><p><a href={source.qplusIdentifier} target="_blank" rel="noreferrer">PMDA page 1: QPlus notification</a></p></details>
   </>}
  </article>)}
  </div>
  <p>Supporting evidence only. No trade, product counts or downloads change.</p>
 </section>;
}
