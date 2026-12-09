import {routeHref,type Route} from './model';
import {selectWorkcellSourceContext,workcellContext as a} from './workcell-source-context';
import {anvisaNotificationHistory,anvisaWorkcellCancellation,selectBrazilNotificationHistory} from './brazil-anvisa-notification-history';
const date=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});

export function WorkcellSourceContext({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
 const view=selectWorkcellSourceContext(route);
 if(!view)return null;
 const other=route.page==='products'?'regulation':'products';
 const hasExistingBrazilRecord=selectBrazilNotificationHistory(route).some(row=>row.id===anvisaWorkcellCancellation.id);
 const decision=anvisaNotificationHistory.decisions[anvisaWorkcellCancellation.kind];
 return <section className="ledger" aria-labelledby="workcell-source-context">
   <p className="kicker">SUPPORTING SOURCE RECORDS · NOT A PRODUCT OR SHIPMENT COUNT</p>
   <h2 id="workcell-source-context">STA Workcell Max: separate records by country</h2>
   {view.ca.length>0&&<article aria-labelledby="workcell-ca-design">
     <h3 id="workcell-ca-design">United States: California support and attachment designs</h3>
     <p>California HCAI issued these design preapprovals on <time dateTime={a.approvalDate}>29 July 2024</time> under its {a.codeCycle} code cycle. It names {a.manufacturer} as manufacturer and {a.applicant} as applicant. That does not make the applicant an importer, dealer or installation contractor.</p>
     <ul>{view.ca.map(r=><li key={r.id}><a href={'https://hcai.ca.gov/document/'+r.id+'/#page=1'} target="_blank" rel="noreferrer">{r.id} cover (new tab)</a> · {r.component}.</li>)}</ul>
     <p>They apply to the stated supports and attachments, not to the whole device. No exact catalogue reference, current project suitability, FDA authorization, purchase or installation was verified. <a href={a.index} target="_blank" rel="noreferrer">Official California program (new tab)</a></p>
   </article>}
   {view.fr&&<article aria-labelledby="workcell-fr-lab">
     <h3 id="workcell-fr-lab">France: reported lab configuration, separate from accreditation</h3>
     <p>The Hauts du Chazal lab in Besançon reported {a.reportedTracks} Workcell Max connected to {a.reportedAnalyzers} STA R Max analyzers in a 2025–26 industry interview. The interview describes a sthemO connection as planned, not installed. <a href={a.frenchInterview} target="_blank" rel="noreferrer">Lab interview (new tab)</a></p>
     <p>The independent Cofrac scope names STAR MAX 3 STAGO at the site. It does not name Workcell, count analyzers or confirm an exact model match with the interview. Neither record verifies delivery, an installation date or current operation. <a href={a.cofrac} target="_blank" rel="noreferrer">Cofrac scope, page 18 (new tab)</a></p>
   </article>}
   {view.br&&<article aria-labelledby="workcell-br-catalogue">
     <h3 id="workcell-br-catalogue">Brazil: a catalogue string is not the regulator's identifier</h3>
     <p>The December 2025 Stago catalogue prints {a.brCatalogueAsPrinted}, with a different digit count from AnvisaLegis ID {a.brExactDecisionId}. Do not treat those strings as equivalent or the catalogue as proof of current authorization. <a href={a.brCatalogue} target="_blank" rel="noreferrer">Brazil catalogue, page 10 (new tab)</a></p>
     {hasExistingBrazilRecord
       ?<p>The decision is shown once in the Brazilian cancellation history. <button type="button" onClick={()=>document.getElementById('br-historical-'+anvisaWorkcellCancellation.id)?.focus()}>Go to the exact cancellation record</button></p>
       :<p><a href={a.brDecision} target="_blank" rel="noreferrer">Official AnvisaLegis decision {decision.name} (new tab)</a>. The exact ID was cancelled at the company's request effective <time dateTime={decision.effective}>{date.format(new Date(decision.effective+'T00:00:00Z'))}</time>. That does not establish a recall or what kind of registration the original record used.</p>}
   </article>}
   <p><a href={href({...route,page:other})}>View this context in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
 </section>;
}
