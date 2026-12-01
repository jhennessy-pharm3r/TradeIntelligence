import type {Claim,Source} from './model';
import {refusalChargeEvidence} from './refusal-charge-evidence';
import {historicalRefusalAddress} from './historical-refusal-address';

export function RefusalChargeEvidence({claim,source}:{claim:Claim;source:Source}){
  const evidence=refusalChargeEvidence(claim,source);
  const address=historicalRefusalAddress(claim,source);
  if(!evidence&&!address)return null;

  return <>
  {address&&<section className="catalogue-reader" aria-labelledby="historical-refusal-address-title">
    <h4 id="historical-refusal-address-title">Manufacturer address as reported on this refusal</h4>
    <p>The FDA refusal dated <time dateTime={address.refusalDate}>{address.refusalDate}</time> reports the following address for manufacturer FEI {address.fei}.</p>
    <dl>
      <dt>Address line 1</dt><dd>{address.line1}</dd>
      {address.line2&&<><dt>Address line 2</dt><dd>{address.line2}</dd></>}
      <dt>Locality</dt><dd>{address.locality}</dd>
      <dt>Province</dt><dd>{address.province||'Not reported'}</dd>
      <dt>Manufacturer country</dt><dd>{address.country}</dd>
      <dt>FDA source row</dt><dd>{address.locator}</dd>
    </dl>
    <p>This is a dated, reported address. It does not establish an FDA-registered or current operating site, ownership, importer-of-record identity, or a physical shipment.</p>
  </section>}
  {evidence&&<section className="catalogue-reader" aria-labelledby="refusal-charge-evidence-title">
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
  </section>}
  </>;
}
