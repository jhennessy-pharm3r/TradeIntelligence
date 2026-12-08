import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {routeHref,type Route} from './model';
import {italyProductRegister,productRegisterCoverage,type RegisterJurisdiction} from './product-register-coverage';
import {CanadaLicenceCohort} from './CanadaLicenceCohort';
import type {CanadaLicenceView} from './canada-mdall-licence-cohort';
import {CanadaEquipmentEvidence} from './CanadaEquipmentEvidence';
import {BrazilEquipmentEvidence} from './BrazilEquipmentEvidence';
import {TfdaInstrumentEvidence} from './TfdaInstrumentEvidence';
import {AdministrativeInstrumentRegister} from './AdministrativeInstrumentRegister';
import './product-register-coverage.css';

const linkId=(jurisdiction:RegisterJurisdiction)=>'product-register-open-'+jurisdiction;
type Transition={from:string;to:string;jurisdiction:RegisterJurisdiction;landed:boolean};

export function ProductRegisterCoverage({route,canadaBrowse}:{route:Route;canadaBrowse?:CanadaLicenceView}){
  const cards=productRegisterCoverage(route);
  const location=routeHref(route);
  const reader=useRef<HTMLDivElement>(null);
  const transition=useRef<Transition|null>(null);
  const selected=route.jurisdiction?cards[0]?.jurisdiction:undefined;
  useLayoutEffect(()=>{
    const pending=transition.current;
    if(!pending)return;
    if(location===pending.to&&reader.current){
      reader.current.focus();
      pending.landed=true;
    }else if(location===pending.from){
      if(pending.landed){
        document.getElementById(linkId(pending.jurisdiction))?.focus();
        pending.landed=false;
      }
    }else transition.current=null;
  },[location]);
  const remember=(event:MouseEvent<HTMLAnchorElement>,to:string,jurisdiction:RegisterJurisdiction)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    transition.current={from:location,to,jurisdiction,landed:false};
  };

  if(!cards.length)return null;
  const filtering=Boolean(route.q.trim());
  return <>
    <section className="ledger product-register-coverage" aria-labelledby="product-register-coverage-title">
      <p className="kicker">SUPPORTING SOURCE RECORDS</p>
      <h2 id="product-register-coverage-title">Equipment records by regulator</h2>
      <p>Canada shows source records for the same published licence–device pairs, not additional findings. Brazil, Italy and Taiwan have separate supporting Products table exports. Those records do not count as published findings or appear in Evidence downloads. Do not add unlike register units or treat them as a company product count.</p>
      <ul aria-label="Reviewed source registers">
        {cards.map(card=>{
          const href=routeHref(card.target);
          const active=selected===card.jurisdiction;
          return <li key={card.jurisdiction}>
            <h3>{card.country}</h3>
            <p><strong>{card.source}</strong> · {card.dataset}</p>
            <p>{filtering?
              <><strong>{card.inView} of {card.reviewed}</strong> reviewed {card.reviewed===1?card.singular:card.plural} {card.inView===1?'matches':'match'} this search.</>:
              <><strong>{card.reviewed}</strong> reviewed {card.reviewed===1?card.singular:card.plural}.</>}
              {' '}{card.grain}.</p>
            <ul className="product-register-dates" aria-label="Source dates">
              {card.stamps.map(stamp=><li key={stamp.label}>{stamp.label}: <time dateTime={stamp.value}>{stamp.value}</time></li>)}
            </ul>
            <p>{card.limit}</p>
            {active?<button type="button" onClick={()=>reader.current?.focus()}>Go to {card.country} source records</button>:
              <a id={linkId(card.jurisdiction)} href={href} onClick={event=>remember(event,href,card.jurisdiction)}>{card.entry}</a>}
          </li>;
        })}
      </ul>
    </section>
    {selected&&<div key={selected} ref={reader} role="group" aria-label="Selected supporting register" tabIndex={-1}
      className="product-register-target">
      {selected==='CA'&&<>{canadaBrowse&&<CanadaLicenceCohort route={route} result={canadaBrowse}/>}<CanadaEquipmentEvidence route={route}/></>}
      {selected==='BR'&&<BrazilEquipmentEvidence route={route}/>}
      {selected==='TW'&&<TfdaInstrumentEvidence route={route}/>}
      {selected==='IT'&&<AdministrativeInstrumentRegister route={route} register={italyProductRegister} coverageNote={
        <p role="note"><strong>Weekly archive check:</strong> The November 16, 23 and 30, 2026 change files matched none of the 10 reviewed type × RDM identifiers.
          {' '}This does not establish absence from the full register, current authorization or availability.
          {' '}VAT coverage was incomplete.
          {' '}<a href="https://www.dati.salute.gov.it/it/dataset/dispositivi-medici-variazioni-settimanali/" target="_blank" rel="noreferrer">Ministry archive index (new tab)</a>.
        </p>
      }/>}
    </div>}
  </>;
}
