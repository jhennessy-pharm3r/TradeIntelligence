import type {Claim,Source} from './model';
import {refusalChargeEvidence} from './refusal-charge-evidence';

export function RefusalChargeEvidence({claim,source}:{claim:Claim;source:Source}){
  const evidence=refusalChargeEvidence(claim,source);
  if(!evidence)return null;

  return <section className="catalogue-reader" aria-labelledby="refusal-charge-evidence-title">
    <h4 id="refusal-charge-evidence-title">FDA refusal charge references</h4>
    <p>FDA’s refusal record reports these numeric charge IDs (ASC_ID). The codes and sections below are the corresponding entries in FDA’s archive dictionary.</p>
    <dl>
      <dt>Refusal date</dt><dd><time dateTime={evidence.refusalDate}>{evidence.refusalDate}</time></dd>
      <dt>ZIP member date</dt><dd><time dateTime={evidence.memberDate}>{evidence.memberDate}</time> (no time zone)</dd>
      <dt>Dictionary file</dt><dd>{evidence.member}</dd>
    </dl>
    <p>The ZIP member date reflects packaging. It does not establish which dictionary wording was in effect on the refusal date. These are reference entries, not evidence of a final outcome, current regulatory status, or refusal rate.</p>
    <ul aria-label="Charge IDs reported on this refusal line">
      {evidence.mappings.map(row=><li key={row.id}><dl aria-label={'Charge ID '+row.id}>
        <dt>Charge ID</dt><dd>{row.id}</dd>
        <dt>Source code</dt><dd>{row.code}</dd>
        <dt>Source section</dt><dd>{row.section}</dd>
      </dl></li>)}
    </ul>
    <p><a href={evidence.archiveUrl} target="_blank" rel="noreferrer">Open FDA ZIP with charge dictionary (new tab)</a></p>
  </section>;
}
