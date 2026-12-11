import {routeHref,type Route} from './model';
import reference from '../lanes/j-i-tw-archived-lot-notices-20261211/receipt.json';

const {asserachrom2017:vwf,ddi2025:ddi,pins}=reference;
const colombiaTitle='co-vwf-cb-historical-notice';
const coTerms=new Set([vwf.catalogueReference,vwf.lot.toLowerCase(),vwf.colombia.alert.toLowerCase(),
 vwf.colombia.registrationAsCited.toLowerCase(),'2012rd-0002300','asserachrom vwf:cb']);
const outward=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label}</a>;

export function ColombiaHistoricalVwfLot({route}:{route:Route}){
 const s=vwf.colombia;
 if(route.record||route.jurisdiction!=='CO'||!['regulation','products'].includes(route.page)||
    !coTerms.has(route.q.trim().toLowerCase().replace(/\s+/g,' ')))return null;
 const taiwan=routeHref({...route,jurisdiction:'TW',q:'Taiwan notice '+vwf.taiwanNotice,record:'',twRegister:undefined});
 return <section className="ledger" aria-labelledby={colombiaTitle}>
  <p className="kicker">COLOMBIA · HISTORICAL RECALL NOTICE</p>
  <h2 id={colombiaTitle} tabIndex={-1}>Colombia INVIMA {s.alert}: Asserachrom VWF:CB</h2>
  <p>REF {vwf.catalogueReference} · lot {vwf.lot} · notice dated <time dateTime={s.noticeDate}>{s.noticeDate}</time>.</p>
  <p>The notice cites {s.registrationAsCited}, names {s.importerAsNamedInNotice} as importer and {s.manufacturerAsNamedInNotice} as manufacturer for this record. It does not identify a shipment, quantity, customs importer of record or current role.</p>
  <p>The index dated <time dateTime={s.indexDate}>{s.indexDate}</time> lists the <strong>alert</strong> as closed. That is not the status of the registration.</p>
  <p>{outward(pins.co2017.url+'#page=1','Original INVIMA notice, page 1')} · {outward(pins.co2019.url+'#page=6','INVIMA consolidated index, page 6')}</p>
  <p><a href={taiwan} data-finding-opener="historical-vwf:co-to-tw" data-finding-destination="tw-other-imports-title">Compare Taiwan FDA notice {vwf.taiwanNotice}</a>. Taiwan’s reported boxes apply to Taiwan alone.</p>
 </section>;
}

export function TwArchivedVwfCrossCheck({route,noticeId}:{route:Route;noticeId:string}){
 if(noticeId!==vwf.taiwanNotice)return null;
 // Colombia has no standalone Trade shipment record for this event.
 const colombia=routeHref({...route,page:route.page==='regulation'?'regulation':'products',jurisdiction:'CO',
  q:vwf.colombia.alert,record:'',twRegister:undefined});
 return <details data-restore-finding-disclosure>
  <summary>Compare the same lot in German and Colombian records</summary>
  <p>The German-hosted manufacturer template {vwf.germanHosted.manufacturerNotice} prints REF {vwf.catalogueReference}, lot {vwf.lot}, without an exact letter date. The host is not evidence of German distribution.</p>
  <p>{outward(pins.de2017.url+'#page=1','BfArM-hosted letter, page 1')} · <a href={colombia}
    data-finding-opener="historical-vwf:tw-to-co" data-finding-destination={colombiaTitle}>Open Colombian notice {vwf.colombia.alert}</a>.</p>
  <p>The matching foreign records give no quantity. Taiwan’s {vwf.taiwanAffectedBoxes} affected boxes are not attributed to either other country.</p>
 </details>;
}

export function TwArchivedDdiCrossCheck({noticeId}:{noticeId:string}){
 if(noticeId!==ddi.taiwanNotice)return null;
 return <details>
  <summary>Compare the 2025 lots in the German-hosted letter</summary>
  <p>Manufacturer notice {ddi.germanHosted.manufacturerNotice}, dated <time dateTime={ddi.germanHosted.letterDate}>{ddi.germanHosted.letterDate}</time>, prints the exact same REF {ddi.catalogueReference}, DI {ddi.udiDi}, and two lots ({ddi.germanHosted.lots.join(' and ')}).</p>
  <p>{outward(pins.de2025.url+'#page=1','BfArM-hosted original letter, page 1')}. The {ddi.taiwanAffectedUnits} affected units are Taiwan’s count alone. The letter does not show a German quantity or a route between countries.</p>
 </details>;
}
