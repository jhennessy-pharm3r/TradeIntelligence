import {routeHref,type Route} from './model';
import {qplusPediatricResearch,selectQPlusPediatricResearch,selectEarlierQPlusPediatricResearch,selectStanfordQPlusPilot} from './qplus-pediatric-studies';
const fmt=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const day=(value:string)=>fmt.format(new Date(value+'T00:00:00Z'));
export function QPlusPediatricStudies({route}:{route:Route}){
 const studies=selectQPlusPediatricResearch(route);
 const earlier=selectEarlierQPlusPediatricResearch(route);
 const completed=selectStanfordQPlusPilot(route);
 if(!studies.length&&!earlier&&!completed)return null;
 const other=route.page==='products'?'regulation':'products';
 const institutionCount=new Set(studies.flatMap(r=>r.sites.map(s=>[s.facility,s.city,s.country].join('|')))).size;
 return <section className="ledger" aria-labelledby="qplus-pediatric-studies">
  <p className="kicker">PEDIATRIC RESEARCH · STUDY STATUS</p>
  <h2 id="qplus-pediatric-studies">Quantra QPlus pediatric research records</h2>
  {studies.length>0&&<p>{institutionCount} distinct planned {institutionCount===1?'institution':'institutions'} in this view. {studies.length===1?'The listed plan was':'The listed plans were'} not yet recruiting when checked on <time dateTime={qplusPediatricResearch.checkedUtcDate}>{day(qplusPediatricResearch.checkedUtcDate)}</time>. A listed location is not evidence of enrollment, use, purchase, or delivery.</p>}
  <p>These are QPlus studies, not QStat studies, and not a pediatric clearance. The dated <a href={qplusPediatricResearch.fdaDeNovoRecordUrl} rel="noreferrer" target="_blank">FDA De Novo record</a> and the later <a href={qplusPediatricResearch.fdaModificationRecordUrl} rel="noreferrer" target="_blank">FDA 510(k) record</a> both describe patients aged {qplusPediatricResearch.fdaMinAgeAsReviewed} and older.</p>
  {completed&&<article aria-labelledby={completed.id}>
   <h3 id={completed.id}>Completed Stanford pilot · {completed.id}</h3>
   <p>The published pilot names {completed.publicationSite} in {completed.city}. The trial registry labels the site {completed.registrySite}. These are two sources for one study, not two sites.</p>
   <p>The registry records completion on <time dateTime={completed.actualCompletion}>{day(completed.actualCompletion)}</time> and lists <strong>{completed.registryActualEnrollment} actual enrollment</strong>. The paper reports <strong>{completed.publicationConsented} consented</strong> and <strong>{completed.publicationAnalyzed} analyzed</strong>. These are separate reported measures, not counts to add.</p>
   <p>The study compared {completed.device} with the hospital's standard {completed.careComparator}. QPlus measurements were for research and did not guide care. This does not show a purchase or routine clinical use.</p>
   <ul>
    <li><a href={'https://clinicaltrials.gov/study/'+completed.id} rel="noreferrer" target="_blank">Original Stanford trial registry</a></li>
    <li><a href={'https://pubmed.ncbi.nlm.nih.gov/'+completed.pmid+'/'} rel="noreferrer" target="_blank">Published pilot abstract in PubMed</a> · <time dateTime={completed.publicationDate}>{day(completed.publicationDate)}</time></li>
    <li><a href={'https://doi.org/'+completed.doi} rel="noreferrer" target="_blank">Journal publication</a></li>
   </ul>
   <p><a href={routeHref({...route,page:other,q:completed.id,record:''})}>See {completed.id} in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
  </article>}
  {earlier&&<article aria-labelledby={earlier.id}>
   <h3 id={earlier.id}>Earlier terminated study · {earlier.id}</h3>
   <p>The registry lists {earlier.actualEnrollment} as actual enrollment and records that the investigator moved institutions. This is independent of the two planned studies and is not a product withdrawal or a report of clinical performance.</p>
   <p>Listed institution: {earlier.sites[0].facility}, {earlier.sites[0].city}. Completion date shown: <time dateTime={earlier.actualCompletion}>{day(earlier.actualCompletion)}</time>.</p>
   <p><a href={'https://clinicaltrials.gov/study/'+earlier.id} rel="noreferrer" target="_blank">Original terminated study record</a></p>
  </article>}
  {studies.map(s=><article key={s.id} aria-labelledby={s.id}>
   <h3 id={s.id}>{s.kind} · {s.id}</h3>
   <p>{s.sponsor} protocol {s.protocol}. The study-wide estimate is {s.estimatedEnrollment} participants, not a site count or actual enrollment. Estimated start: <time dateTime={s.estimatedStart}>{day(s.estimatedStart)}</time>.</p>
   <details><summary>Planned locations and registry record</summary>
    <ul>{s.sites.map(h=><li key={[h.facility,h.city,h.country].join('|')}>{[h.facility,h.city,h.state,h.country].filter(Boolean).join(', ')}</li>)}</ul>
    <a href={'https://clinicaltrials.gov/study/'+s.id} rel="noreferrer" target="_blank">Original registry record {s.id}</a>
   </details>
   <p><a href={routeHref({...route,page:other,q:s.id,record:''})}>See {s.id} in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
  </article>)}
 </section>;
}
