import type {Route} from './model';
import {routeHref} from './model';
import {selectArgentinaTcoagProcurement} from './argentina-tcoag-procurement';

const format=(minor:number)=>'ARS '+new Intl.NumberFormat('en-CA',{minimumFractionDigits:minor%100?2:0,maximumFractionDigits:2}).format(minor/100);

export function ArgentinaTcoagProcurement({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
  const selection=selectArgentinaTcoagProcurement(route);
  if(!selection)return null;
  const {illia,argerich}=selection;
  const exact=(q:string)=>href({...route,q,jurisdiction:'AR',record:''});
  return <section className="ledger" aria-labelledby="ar-tcoag-procurement">
    <p className="kicker">ARGENTINA · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="ar-tcoag-procurement">Buenos Aires: equipment loans and supply awards</h2>
    <p>Local hospital records name MEDICA TEC as supplier. The award amounts cover supplies, not the loaned instruments. These public filings do not establish delivery, actual payment, shipments or a current trading relationship.</p>
    {illia&&<section aria-labelledby="ar-illia-device">
      <h3 id="ar-illia-device">Hospital Illia: one Destiny Plus serial</h3>
      <p>{illia.buyer} · {illia.displaySerial} · {illia.proceedings.length} {illia.proceedings.length===1?'tender record':'tender records'} in view. A repeat serial links filings, not uninterrupted operation.</p>
      <ol>{illia.proceedings.map(row=><li key={row.actId}>
        <p><a href={exact(row.tenderId)}>{row.tenderId}</a> · Decision <time dateTime={row.decisionDate}>{row.decisionDate}</time> · published <time dateTime={row.publicationDate}>{row.publicationDate}</time>.</p>
        {row.award?<p><strong>{format(row.award.amountMinor)}</strong> awarded for {row.award.lineCount} reagent lines. The act cites a separate equipment decision.</p>:<p>Equipment placement and return terms; no instrument purchase price stated.</p>}
        <p><a href={row.source.url} target="_blank" rel="noreferrer">Act {row.actId}, Gazette {row.source.issue} (new tab)</a> · PDF pp. {row.source.pdfPages.join('–')}.</p>
        {row.relatedAward&&<p><strong>{format(row.relatedAward.amountMinor)}</strong> awarded separately for {row.relatedAward.lineCount} supply lines under this tender, not for another analyzer. Decided <time dateTime={row.relatedAward.actDate}>{row.relatedAward.actDate}</time> · published <time dateTime={row.relatedAward.publicationDate}>{row.relatedAward.publicationDate}</time>. <a href={row.relatedAward.url} target="_blank" rel="noreferrer">Final award {row.relatedAward.act}, Gazette {row.relatedAward.issue} (new tab)</a> · PDF p. {row.relatedAward.operativePage}.</p>}
      </li>)}</ol>
      <p><a href={exact(illia.displaySerial)}>View every proceeding for this serial</a></p>
    </section>}
    {argerich&&<section aria-labelledby="ar-argerich-award">
      <h3 id="ar-argerich-award">Hospital Argerich: separate supply award</h3>
      <p>{argerich.buyer} · <a href={exact(argerich.tenderId)}>{argerich.tenderId}</a> · <strong>{format(argerich.supplyAward.amountMinor)}</strong> for {argerich.supplyAward.lineCount} supply lines.</p>
      <p>Decision <time dateTime={argerich.decisionDate}>{argerich.decisionDate}</time> · published <time dateTime={argerich.publicationDate}>{argerich.publicationDate}</time>. The loan terms name DT100 serial {argerich.loan.dt100SerialAsFiled} and Destiny Plus, but report no usable Destiny Plus serial or exact unit count.</p>
      <p><a href={argerich.source.url} target="_blank" rel="noreferrer">Act {argerich.actId}, Gazette {argerich.source.issue} (new tab)</a> · PDF pp. {argerich.source.pdfPages[0]}–{argerich.source.pdfPages.at(-1)}.</p>
    </section>}
    <p>Supporting evidence only. It does not add to published findings or Evidence downloads.</p>
  </section>;
}
