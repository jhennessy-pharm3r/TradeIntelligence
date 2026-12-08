import {useLayoutEffect,useRef,type MouseEvent,type MouseEventHandler} from 'react';
import {routeHref,type Route} from './model';
import {pharmacProcurementView,publicProcurementView} from './public-procurement';
import {ProcurementDate,ProcurementRecord} from './ProcurementRecord';
import {UtHealthOrderEvidence} from './UtHealthOrderEvidence';
import scheduleCoverage from './pharmac-december-coverage.runtime.json';
import './public-procurement.css';

type Scope='US'|'NZ';
type Transition={from:string;to:string;scope:Scope;landed:boolean};

export function PublicProcurementEvidence({route}:{route:Route}){
  const view=publicProcurementView(route);
  const href=routeHref(route), detail=useRef<HTMLDivElement>(null);
  const pending=useRef<Transition|null>(null);
  useLayoutEffect(()=>{
    const transition=pending.current;
    if(!transition)return;
    if(href===transition.to&&detail.current){
      detail.current.focus();
      transition.landed=true;
    }else if(href===transition.from&&transition.landed){
      document.getElementById('procurement-open-'+transition.scope)?.focus();
      transition.landed=false;
    }
  },[href]);
  if(!view)return null;
  const selected=route.jurisdiction==='US'||route.jurisdiction==='NZ';
  const open=(scope:Scope)=>(event:MouseEvent<HTMLAnchorElement>)=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    pending.current={from:href,to:routeHref({...route,jurisdiction:scope}),scope,landed:false};
  };
  return <section className="ledger procurement-evidence" aria-labelledby="procurement-evidence-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE</p>
    <h2 id="procurement-evidence-title">Public procurement records</h2>
    <p>Listing notices and an order line document different stages. Neither proves delivery, an import or a trading partnership. These supporting records are not included in published findings or downloads.</p>
    <div key={route.jurisdiction} ref={selected?detail:undefined} role={selected?'group':undefined}
      aria-label={selected?'Selected public procurement evidence':undefined} tabIndex={selected?-1:undefined}
      className="procurement-evidence-body">
      {view.unitedStates&&<UtHealthOrderEvidence route={route} view={view.unitedStates} onOpen={open('US')}/>}
      {view.newZealand&&<PharmacProcurementEvidence route={route} view={view.newZealand} onOpen={open('NZ')}/>}
    </div>
  </section>;
}

function PharmacProcurementEvidence({route,view,onOpen}:{
  route:Route;view:NonNullable<ReturnType<typeof pharmacProcurementView>>;onOpen:MouseEventHandler<HTMLAnchorElement>
}){
  const entry=view.mode==='entry';
  const process=view.mode==='scoped'?view.process:undefined;
  return <section aria-labelledby="pharmac-listing-evidence-title">
    <h3 id="pharmac-listing-evidence-title">New Zealand listing evidence</h3>
    <p>Pharmac publicly linked its consultation and final announcement for one nonexclusive national listing amendment. This is not a purchase order or product authorization.</p>
    <p><a id={entry?'procurement-open-NZ':undefined} href={routeHref({...route,jurisdiction:entry?view.jurisdiction:''})} onClick={entry?onOpen:undefined}>
      {entry?'View New Zealand listing evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {!entry&&!process&&<p className="empty" role="status">No reviewed New Zealand listing process matches this search. This is not a check of other notices.</p>}
    {process&&<>
      <p><strong>Publisher:</strong> {process.publisher}. The announcement explicitly links to the proposal. These are two publications, not two agreements.</p>
      <p>Different printed supplier labels are shown below. The notice and its link do not verify an Australian legal identifier, a New Zealand branch, ownership or Stago’s relationship to any other company.</p>
      <ProcurementRecord id="pharmac-consultation" title="Consultation" fields={[
        {label:'Supplier as named in the proposal',value:process.consultation.supplierAsNamed},
        {label:'Consultation publication date',value:<ProcurementDate value={process.consultation.pageDate}/>},
        {label:'Stated consultation closing date',value:<ProcurementDate value={process.consultation.consultationClosingDate}/>},
        {label:'Proposed listing date',value:<ProcurementDate value={process.consultation.proposedListingDate}/>},
        {label:'Page footer date (not publication or listing)',value:<ProcurementDate value={process.consultation.footerDate}/>},
        {label:'Source location',value:process.consultation.source.locator},
      ]} audit={{summary:'Audit original consultation',captured:process.retrievedUtcDate,sha256:process.consultation.source.sha256,
        url:process.consultation.source.url,linkLabel:'Open original Pharmac consultation (new tab)'}}/>
      <ProcurementRecord id="pharmac-announcement" title="Listing decision announcement" fields={[
        {label:'Supplier as named in the decision',value:process.announcement.supplierAsNamed},
        {label:'Announcement publication date',value:<ProcurementDate value={process.announcement.pageDate}/>},
        {label:'Listing date as announced',value:<ProcurementDate value={process.announcement.listingDateAsAnnounced}/>},
        {label:'Schedule location as announced',value:'Part III of Section H of the Pharmaceutical Schedule'},
        {label:'Page footer date (not announcement or listing)',value:<ProcurementDate value={process.announcement.footerDate}/>},
        {label:'Source location',value:process.announcement.source.locator},
      ]} audit={{summary:'Audit original decision',captured:process.retrievedUtcDate,sha256:process.announcement.source.sha256,
        url:process.announcement.source.url,linkLabel:'Open original Pharmac decision (new tab)'}}/>
      <p>The notices do not establish a current contract, what a hospital purchased, delivery, shipment or product identity or authorization.</p>
      <details className="catalogue-reader" aria-label="December 2026 Pharmac schedule coverage">
        <summary>What the December 2026 schedule covers</summary>
        <p>Pharmac's list now covers only the categories it manages. Health NZ manages diagnostic and lab equipment, including point-of-care testing, and laboratory consumables. The two December workbooks do not cover the whole New Zealand market.</p>
        <p>Neither workbook contained the name Stago in the supplier, brand or product description fields reviewed:</p>
        <ul>{scheduleCoverage.workbooks.map(w=><li key={w.label}>{w.label}: <strong>{w.matchedRows} matches in {new Intl.NumberFormat('en-NZ').format(w.rows)} rows</strong></li>)}</ul>
        <p>That does not show that Stago was delisted or that its products are absent from New Zealand. It does not confirm current contracts, purchases or shipments.</p>
        <p><a href={scheduleCoverage.landing} target="_blank" rel="noreferrer">Open Pharmac's hospital device list (new tab)</a> · listed {scheduleCoverage.publishedAsLabelled}, effective {scheduleCoverage.effectiveAsLabelled}.</p>
      </details>
      <p>{process.licence.attribution} <a href={process.licence.url} target="_blank" rel="noreferrer">CC BY 4.0 (new tab)</a>.</p>
    </>}
  </section>;
}
