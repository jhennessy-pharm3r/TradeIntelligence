import type {Route} from './model';
import {pallars,berga,selectPallarsBerga} from './organization-procurement/spain-pallars-berga';

const euro=(cents:number)=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(cents/100);
const quantity=(n:number)=>new Intl.NumberFormat('en-GB').format(n);
const date=(s:string)=><time dateTime={s}>{new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'))}</time>;
const scopedHref=(workspace:'products'|'organization',q:string)=>'#/'+workspace+'?'+new URLSearchParams({country:'ES',q}).toString();
const source=(url:string,label:string)=><a href={url} target="_blank" rel="noreferrer">{label} (new tab)</a>;

export function SpainPallarsBerga({route}:{route:Route}){
 const view=selectPallarsBerga(route);
 if(!view?.pallars&&!view?.berga)return null;
 return <section className="ledger" aria-labelledby="es-pallars-berga-heading">
  <p className="kicker">SPAIN · PUBLIC PROCUREMENT EVIDENCE</p>
  <h2 id="es-pallars-berga-heading">Catalonia coagulation procurement: Pallars and Berga</h2>
  <p>Two separate cases. Neither confirms stock delivered, an installed analyzer, actual spend or a shipment.</p>
  {view.pallars&&<article className="catalogue-reader" aria-labelledby="es-pallars-heading">
   <h3 id="es-pallars-heading">{pallars.buyer}: signed reagent and equipment-use contract</h3>
   <p>{pallars.authority} · file {pallars.key} · supplier ID {pallars.supplierId}. The signed copy uses both {pallars.supplierSpellings.join(' and ')}.</p>
   <p>Signed {date(pallars.signed)}. Initial term printed in the contract: {date(pallars.term.start)} through {date(pallars.term.end)}.</p>
   <p>Contract total: <strong>{euro(pallars.netCents)} before VAT</strong> ({euro(pallars.grossCents)} including VAT).</p>
   <p>The award date printed in the signed copy, {date(pallars.discrepancy.awardAsPrinted)}, predates the stated procurement start, {date(pallars.discrepancy.initiatedAsPrinted)}. The regional procurement publication lists the award on {date(pallars.awardRegister)}, published {date(pallars.awardPublished)}. The original award decision was not retrieved.</p>
   {route.page==='products'&&<p><a href={scopedHref('organization',pallars.key)}>Open the full Pallars contract in Organization</a></p>}
   <h4>Annex 1: exact reagent lines</h4>
   <ul>{view.refs.map(row=><li key={row.ref}>REF <strong>{row.ref}</strong> · {row.line}: <strong>{quantity(row.tests)} estimated tests</strong>, {euro(row.netCents)} before VAT. {route.page==='organization'&&<a href={scopedHref('products',row.ref)}>Look up REF {row.ref} in Product 360</a>}</li>)}</ul>
   <p>Estimated tests are not kits, deliveries or affected lots. Matching a REF elsewhere does not connect this hospital to those lots.</p>
   {route.page==='organization'&&<details><summary>Pallars extension history</summary>
    <ul>{pallars.extensions.map(e=><li key={e.start}>{date(e.start)} to {date(e.end)}: <strong>{euro(e.netCents)} before VAT</strong> ({e.label}).</li>)}</ul>
    <p>These extend the same contract, not three new awards. The 2024 extension starts before the printed initial end date, and its signed terms and annex disagree by €0.06 on VAT-inclusive cost. For the short 2026 extension, the resolution and annex show 2 February; the signed clause and contract register show 1 February. No paid or delivered quantities are known.</p>
   </details>}
   <details><summary>Original Pallars documents</summary><ul>
    <li>{source(pallars.source+'#page=1','Signed contract and printed dates, page 1')}</li>
    <li>{source(pallars.source+'#page=2','Term and total, page 2')}</li>
    <li>{source(pallars.source+'#page=4','Annex 1 reagent references, page 4')}</li>
    <li>{source(pallars.execution,'Pallars official contract and execution publication')}</li>
    <li>{source(pallars.extension2024,'2024 signed extension, page 2')}</li>
    <li>{source(pallars.extension2026,'Short 2026 extension resolution, page 2')}</li>
    <li>{source(pallars.extension2026Signed,'Short 2026 signed extension and prior extension history, page 2')}</li>
   </ul></details>
  </article>}
  {view.berga&&<article className="catalogue-reader" aria-labelledby="es-berga-heading">
   <h3 id="es-berga-heading">{berga.buyer}: coagulation award, lot {berga.lot}</h3>
   <p>{berga.authority} · file {berga.key} · {berga.supplier}, ID {berga.supplierId}.</p>
   <p>Lot {berga.lot} award: <strong>{euro(berga.netCents)} before VAT</strong>; authorized maximum {euro(berga.grossCents)} including VAT. The separate starting budget for this lot was {euro(berga.tenderGrossCents)} including VAT.</p>
   <p>Recommended {date(berga.recommended)}, awarded {date(berga.awarded)} and formalized {date(berga.formalizedLocal)} (Catalonia local date). The signed contract runs up to {berga.initialYears} years from signing, with one possible {berga.possibleExtensionYears}-year extension. These documents do not identify an exact reagent reference or analyzer model for lot 3.</p>
   <details><summary>Original Berga documents</summary><ul><li>{source(berga.award,'Lot award and amount, page 2')}</li><li>{source(berga.tender,'Lot 3 starting budget, page 3')}</li><li>{source(berga.contract,'Signed lot 3 contract and term, page 2')}</li><li>{source(berga.formalizationNotice,'Official formalization notice, lot 3')}</li></ul></details>
  </article>}
 </section>;
}
