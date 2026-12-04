import {useId,useLayoutEffect,useRef} from 'react';
import type {Route} from './model';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {historicalReviewHref,readHistoricalReagentSelection} from './historical-reagent-links';
import {reagentRoles} from './material-assessment/fda-reagent-evidence';
import {HistoricalReagentInvestigation} from './material-assessment/HistoricalReagentInvestigation';

export function HistoricalReagentProductEvidence({route}:{route:Route}){
  const hash=useAnalyticalHash();
  const selection=readHistoricalReagentSelection(hash,route);
  const heading=useRef<HTMLHeadingElement>(null),id=useId();
  useLayoutEffect(()=>{
    if(selection?.status==='valid'&&selection.explicit)heading.current?.focus();
  },[hash,selection?.status,route.q,route.jurisdiction]);
  if(!selection)return null;
  if(selection.status==='blocked')return <section className="ledger" aria-label="Historical reagent source selection"><p role="status">This historical reagent evidence selection does not match the exact reviewed source scope. No observations are shown.</p><a href="#/products">Clear historical selection</a></section>;
  const {decision,rows,selected}=selection;
  return <section className="ledger" aria-labelledby={id}>
    <p className="kicker">HISTORICAL FDA MATERIAL EVIDENCE</p>
    <h3 ref={heading} tabIndex={-1} id={id}>{selected?'Historical reagent observation':'Historical FDA reagent review'} · {decision}</h3>
    <p>These are independently reviewed historical FDA source observations. They are not new application decisions, catalogue variants, current formulations or regulatory assessments.</p>
    {selected?<><dl>
      <dt>Named product family</dt><dd>{selected.product_family}</dd>
      <dt>Material</dt><dd>{selected.material_name}{selected.alias?' ('+selected.alias+')':''}</dd>
      <dt>Association role</dt><dd>{reagentRoles[selected.association_role]}</dd>
      <dt>Biological source description</dt><dd>{selected.biological_origin??'Not established'}</dd>
      <dt>FDA decision date</dt><dd>{selected.decision_date}</dd>
      <dt>Source</dt><dd>{selected.source_publisher} · {selected.source_locator}</dd>
      <dt>Current product-specific applicability</dt><dd>Not assessed</dd>
    </dl><p>{selected.limit}</p>
      <p><a href={selected.source_url} target="_blank" rel="noreferrer">Read exact FDA review page (new tab)</a>{' · '}<a href={selected.register_url} target="_blank" rel="noreferrer">Read FDA decision record (new tab)</a></p>
      <details><summary>Original source verification</summary><p>Reviewed {selected.source_review_date}; independently replayed PDF, {selected.source_original_bytes.toLocaleString('en-US')} bytes. SHA-256 <code>{selected.source_sha256}</code>.</p></details>
      <p><a href={historicalReviewHref(decision)??undefined}>All historical observations in {decision}</a></p>
      <HistoricalReagentInvestigation key={selected.id} initialEvidenceId={selected.id} filter={{product:selected.product_family,material:selected.material_id,role:selected.association_role}}/>
    </>:<ul aria-label="Historical observations in this FDA review">{rows.map(row=><li key={row.id}><strong>{row.product_family} · {row.material_name}</strong><p>{reagentRoles[row.association_role]} · {row.source_locator}. <a href={historicalReviewHref(decision,row.id)??undefined}>Open historical observation: {row.id}</a></p></li>)}</ul>}
  </section>;
}
