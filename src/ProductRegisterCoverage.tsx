import {useLayoutEffect,useRef,type MouseEvent} from 'react';
import {routeHref,type Route} from './model';
import {italyProductRegister,productRegisterCoverage,type RegisterJurisdiction} from './product-register-coverage';
import {CanadaLicenceCohort} from './CanadaLicenceCohort';
import type {CanadaLicenceView} from './canada-mdall-licence-cohort';
import {CanadaEquipmentEvidence} from './CanadaEquipmentEvidence';
import {BrazilEquipmentEvidence} from './BrazilEquipmentEvidence';
import {TfdaInstrumentEvidence} from './TfdaInstrumentEvidence';
import {AdministrativeInstrumentRegister} from './AdministrativeInstrumentRegister';
import euCoverage from '../lanes/d-i-eudamed-comparison-coverage-20261210/summary.json';
import {supplementalEuComparisons} from './EudamedSupplementalEvidence';
import './product-register-coverage.css';

const linkId=(jurisdiction:RegisterJurisdiction)=>'product-register-open-'+jurisdiction;
type Transition={from:string;to:string;jurisdiction:RegisterJurisdiction;landed:boolean};
const euComparisons=[
  {key:'sthemo',label:'sthemO catalogue conflict',query:'sthemo',heading:'eudamed-device-title'},
  {key:'tcoag',label:'Tcoag EU and U.S. records',query:'tcoag eudamed',heading:'eudamed-tcoag-title'},
  {key:'quantra',label:'Quantra analyzer and accessories',query:'08500037610001CX',heading:'quantra-eudamed-title'},
  {key:'sta',label:'STA Compact Max and R Max versions',query:'sta eudamed',heading:'eudamed-sta-instruments-title'},
] as const;
const relatedSourceComparisons=[
  {key:'taiwan-00367',label:'Taiwan licence and device ID for REF 00367',query:'00367',country:'TW',snapshot:'snapshot',heading:'tw-registry-supplement-title'},
  {key:'canada-us-safety',label:'Historical Canada and U.S. recalls',query:'RA-71861',country:'',heading:'ca-us-historical-recall-title'},
  {key:'staclot-actions',label:'Staclot Protein S lot 273074',query:'273074',country:'',heading:'staclot-lot-title'},
] as const;
type EuTransition={from:string;to:string;key:string;heading:string;landed:boolean};

export function ProductRegisterCoverage({route,canadaBrowse}:{route:Route;canadaBrowse?:CanadaLicenceView}){
  const cards=productRegisterCoverage(route);
  const location=routeHref(route);
  const reader=useRef<HTMLDivElement>(null);
  const transition=useRef<Transition|null>(null);
  const euTransition=useRef<EuTransition|null>(null);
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
  useLayoutEffect(()=>{
    const pending=euTransition.current;
    if(!pending)return;
    if(location===pending.to){
      const heading=document.getElementById(pending.heading);
      if(heading){ heading.focus(); pending.landed=true; }
    }else if(location===pending.from){
      if(pending.landed){ document.getElementById('product-register-eu-'+pending.key)?.focus(); pending.landed=false; }
    }else euTransition.current=null;
  },[location]);
  const rememberEu=(event:MouseEvent<HTMLAnchorElement>,to:string,key:string,heading:string)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    euTransition.current={from:location,to,key,heading,landed:false};
  };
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
      {!selected&&!filtering&&!route.jurisdiction&&<nav aria-labelledby="product-register-eu-title" className="product-register-eu">
        <h3 id="product-register-eu-title">Compare EU device identifiers</h3>
        <p>Open a reviewed comparison from the EU device register. The links keep source records separate; they aren’t country filters or product counts.</p>
        <ul>{euComparisons.map(c=>{
          const href=routeHref({...route,q:c.query});
          return <li key={c.key}><a id={'product-register-eu-'+c.key} href={href} onClick={event=>rememberEu(event,href,c.key,c.heading)}>{c.label}</a></li>;
        })}</ul>
        <details>
          <summary>What these comparisons cover</summary>
          <p>In the December 9, 2026 EU extract, these three manufacturer IDs had {euCoverage.totalSourceRows} source rows. Product 360 shows {euCoverage.totalDisplayedRows} of those rows, covering {euCoverage.totalDisplayedPrimaryIds} distinct primary device IDs. The other {euCoverage.totalNotDisplayedRows} rows are not shown in these comparisons.</p>
          <ul>{euCoverage.manufacturerRows.map(r=><li key={r.srn}>{r.manufacturer}: {r.displayedRows} of {r.sourceRows} source rows shown, covering {r.displayedPrimaryIds} distinct primary device IDs.</li>)}</ul>
          <p>This is coverage of one extract, not a portfolio total or a statement of authorization. Two registry rows can share one device ID. The comparisons do not add to published findings or downloads.</p>
        </details>
      </nav>}
      {!selected&&!filtering&&!route.jurisdiction&&<nav aria-labelledby="product-register-eu-supplemental-title" className="product-register-eu">
        <h3 id="product-register-eu-supplemental-title">Additional EU identity checks</h3>
        <p>These source records are separate from the four comparisons and their coverage summary above.</p>
        <ul>{supplementalEuComparisons.map(c=>{
          const href=routeHref({...route,q:c.query});
          return <li key={c.key}><a id={'product-register-eu-'+c.key} href={href} onClick={event=>rememberEu(event,href,c.key,c.heading)}>{c.label}</a></li>;
        })}</ul>
      </nav>}
      {!selected&&!filtering&&!route.jurisdiction&&<nav aria-labelledby="product-register-comparison-title" className="product-register-eu">
        <h3 id="product-register-comparison-title">Compare product records across countries</h3>
        <p>Open the source records side by side. Shared identifiers help match records, but do not establish a shipment or a licence in another country.</p>
        <ul>{relatedSourceComparisons.map(c=>{
          const href=routeHref({...route,q:c.query,jurisdiction:c.country,twRegister:'snapshot' in c?c.snapshot:undefined});
          return <li key={c.key}><a id={'product-register-eu-'+c.key} href={href} onClick={event=>rememberEu(event,href,c.key,c.heading)}>{c.label}</a></li>
        })}</ul>
      </nav>}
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
