import {routeHref,type Route} from './model';
import {qstatDecisionReviewFor} from './qstat-decision-sources';

export function QStatDecisionSources({route}:{route:Route}){
  const view=qstatDecisionReviewFor(route);
  if(!view)return null;
  const other=route.page==='products'?'regulation':'products';
  const href=routeHref({...route,page:other,q:view.decision,record:''});
  const research=routeHref({...route,q:'QStat obstetrics',jurisdiction:'US',record:''});
  return <section className="ledger" aria-labelledby="qstat-review-sources">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="qstat-review-sources">QStat: what the FDA and applicant reported</h2>
    <p>One U.S. decision, {view.decision}, dated <time dateTime={view.decisionDate}>{view.decisionDate}</time>. It added an adult peripartum use for QStat, not QPlus or pediatric use. No exact catalogue number, UDI, buyer or installation is established here.</p>
    <p>The FDA and the applicant reported different figures for their ROTEM comparison. The sources don't establish that the analyses used the same samples. This is not a measure of patient outcomes.</p>
    <ul>{view.reports.map(n=><li key={n.id}><strong>{n.publisher}: {n.percent}%</strong>
      {n.compared===null?' · matching denominator not shown':` · ${n.concordant} of ${n.compared} compared samples`}{' '}
      <a href={n.url} target="_blank" rel="noreferrer">Open {n.publisher} (PDF p. {n.page}, new tab)</a>
    </li>)}</ul>
    <details><summary>Read separate study counts and limitations</summary>
      <ul>
        <li>FDA reviewer: {view.study.obstetric} obstetric patients and {view.study.comparisonParticipants} separate healthy participants used for comparison samples across the {view.study.sites}-site study. <a href={view.study.url} target="_blank" rel="noreferrer">Audit FDA cohort (PDF p. 12)</a></li>
        <li>The separate TEG comparison used {view.teg.comparisonSamples} samples at {view.teg.sites} sites and did not meet its criteria. Its lysis table's {view.teg.lysisNegativeOnly} compared samples were all negative on both devices. <a href={view.teg.url} target="_blank" rel="noreferrer">Audit FDA TEG comparison (PDF p. 13)</a></li>
        <li>The reference study had {view.reference.participants} participants at {view.reference.sites} sites. The separate display study had {view.reference.clinicianReaders} clinician readers. <a href={view.reference.url} target="_blank" rel="noreferrer">Audit other FDA studies (PDF pp. 14–15)</a></li>
      </ul>
      <p>No named trial sites are joined from these reports. Counts describe different groups; do not add them.</p>
    </details>
    <p><a href={href}>Open this same decision in {other==='products'?'Product 360':'Regulatory Exposure'}</a></p>
    <p><a href={research}>See separate obstetric research registrations</a>. These have not been matched to FDA study sites or cohorts.</p>
    <p>Originals checked <time dateTime={view.checkedOn}>{view.checkedOn}</time>. Regulatory-source context only, not clinical advice.</p>
  </section>;
}
