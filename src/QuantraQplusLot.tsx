import {SthemoLaboratoryEvidence} from './SthemoLaboratoryEvidence';
import type {Route} from './model';
import {QuantraLaboratoryEvidence} from './QuantraLaboratoryEvidence';
import {QuantraJapanNotifications} from './QuantraJapanNotifications';
import {QuantraUnihaFrameworks} from './QuantraUnihaFrameworks';
import {qplusLot,qplusLotRoute,selectQplusLot} from './quantra-qplus-lot';

export function QuantraQplusLot({route,href}:{route:Route;href:(target:Route)=>string}){
 const rows=selectQplusLot(route);
 if(!rows)return null;
 return <section className="ledger" aria-labelledby="qplus-lot-title">
   <p className="kicker">PRODUCT SAFETY · SUPPORTING EVIDENCE</p>
   <h2 id="qplus-lot-title">Quantra QPlus: lot {qplusLot.lot}</h2>
   <p>Japan’s recall and a manufacturer notice hosted by Swissmedic both identify QPlus cartridges, REF {qplusLot.ref}, and this exact lot. This does not show a shipment between the countries, a U.S. recall, or Swiss distribution. These supporting records are separate from published findings and downloads.</p>
   <ul>{rows.map(row=><li key={row.country}><article><h3>{row.label} · {row.id}</h3>
    {row.country==='JP'?<><p>The recall began on {row.initiation}. Japan posted it on {row.publication} and corrected the dispatch figures on {row.correction}. The ministry’s index marks the recall complete and does not give a completion date.</p>
    <p>Reported dispatch: {row.dispatch.packs.map(pack=>pack.boxes+' boxes of '+pack.unitsPerBox).join(' and ')} ({row.dispatch.packs.reduce((n,p)=>n+p.boxes*p.unitsPerBox,0)} cartridges) from {row.dispatch.start} through {row.dispatch.end}. Those are cartridges dispatched as reported, not the number recovered or verified imports. Heiwa Bussan is the marketing entity named in the notice, not a verified importer of record.</p></>:<>
    <p>HemoSonics dated the letter {row.letter}. Swissmedic posted it on {row.publication} and updated the publication on {row.languageUpdate}. The notice does not give a Swiss quantity. Dispatch quantities reported by Japan do not apply to Switzerland.</p></>}
    <details className="catalogue-reader"><summary>Original sources and verification</summary>
     <ul>{row.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a><p>{s.bytes.toLocaleString('en-US')} bytes · SHA-256 <code>{s.sha256}</code></p></li>)}</ul>
    </details>
   </article></li>)}</ul>
   {route.page==='products'&&<p><a href={href(qplusLotRoute(route.jurisdiction))}>Open the exact lot in Regulatory Exposure</a></p>}
 </section>;
}

export function QuantraProductEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 return <><QuantraQplusLot route={route} href={href}/><QuantraLaboratoryEvidence route={route}/><QuantraUnihaFrameworks route={route}/><SthemoLaboratoryEvidence route={route}/><QuantraJapanNotifications route={route}/></>;
}
