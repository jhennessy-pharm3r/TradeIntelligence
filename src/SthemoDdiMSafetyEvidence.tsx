import type {Route} from './model';
import source from '../lanes/d-i-eudamed-sthemo-ddi-m-20261210/receipt.json';

const device=source.euDevice;
const shared=source.noticeCopies[0];
const exact=new Set([device.TRADE_NAME.toLowerCase(),device.REFERENCE,'ref '+device.REFERENCE,
 device.PRIMARY_DI,device.BASIC_UDI.toLowerCase(),shared.actionReference.toLowerCase(),shared.lot,shared.printedDeviceIdentifier]);
const countries={DE:'Germany',NL:'Netherlands'} as const;
const Source=({href,children}:{href:string;children:string})=><a href={href} target="_blank" rel="noreferrer">{children}</a>;

export function SthemoDdiMSafetyEvidence({route,href}:{route:Route;href:(target:Route)=>string}){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||!exact.has(route.q.trim().toLowerCase().replace(/\s+/g,' ')))return null;
 const notices=source.noticeCopies.filter(n=>!route.jurisdiction||route.jurisdiction===n.jurisdiction);
 if(!notices.length)return null;
 return <section className="ledger" aria-labelledby="sthemo-ddi-m-title">
  <p className="kicker">PRODUCT SAFETY · SUPPORTING EVIDENCE</p>
  <h2 id="sthemo-ddi-m-title">sthemO DDi M safety notice</h2>
  <p><strong>REF {device.REFERENCE} · lot {shared.lot} · action {shared.actionReference}</strong></p>
  <p>{route.jurisdiction?'This country view shows its published notice, not a local distribution record.':'German and Dutch regulators host differently dated letters for the same manufacturer action and lot. These are not two recalls or evidence of shipments.'}</p>
  <ul className="records">{notices.map(n=>{
   const country=countries[n.jurisdiction as keyof typeof countries];
   return <li key={n.jurisdiction}><article aria-label={country+' notice'}>
    <h3>{country} · {n.host}</h3>
    <p>Manufacturer letter dated <time dateTime={n.printedDate}>{n.printedDate}</time>.</p>
    <p><Source href={n.url+'#page='+n.pdfPage}>{n.host+' original notice, PDF page '+n.pdfPage}</Source></p>
   </article></li>;
  })}</ul>
  <details><summary>How the device identifiers match</summary>
   <p>The {notices.length===1?'letter prints':'letters print'} <code>{shared.printedDeviceIdentifier}</code>. With one leading zero, it matches primary device ID <code>{device.PRIMARY_DI}</code> in the <Source href={source.euExtract.url}>European Commission device extract (large download)</Source>.</p>
   <p>EUDAMED identifies the manufacturer as {device.MF_NAME} ({device.MF_SRN}); its basic device identifier is <code>{device.BASIC_UDI}</code>. The registry row identifies the product, not the affected lot or its destination.</p>
   {!route.jurisdiction&&<p>The <Source href={source.accessGudidExactLookup.url}>exact U.S. AccessGUDID lookup</Source> found no record on December 10, 2026. That does not establish U.S. authorization status. The <Source href={source.separateFdaRecord.url}>{'separate FDA record '+source.separateFdaRecord.recallNumber}</Source> lists REF {source.separateFdaRecord.reference} with a different device ID.</p>}
  </details>
  {route.page==='products'&&<p><a href={href({...route,page:'regulation'})}>Open this notice in Regulatory Exposure</a></p>}
 </section>;
}
