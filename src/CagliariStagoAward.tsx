import type {Route} from './model';
import {selectCagliariAward} from './cagliari-stago-award';

const eur=(value:number)=>'€'+new Intl.NumberFormat('en-IE').format(value);
export function CagliariStagoAward({route}:{route:Route}){
  const award=selectCagliariAward(route);
  if(!award)return null;
  return <section className="ledger" aria-labelledby="cagliari-award-title">
    <p className="kicker">ITALY · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="cagliari-award-title">Cagliari hospital award to Stago Italia</h2>
    <article className="catalogue-reader">
      <h3>Lot {award.lot} · {award.cig}</h3>
      <p>{award.buyer} named {award.awardedParty} the winner. The award is for a four-year supply and service arrangement for a platelet aggregation system. It does not identify an analyzer model.</p>
      <dl>
        <dt>Award amount</dt><dd><strong>{eur(award.awardEurExVat)} excluding VAT</strong> over {award.termYears} years</dd>
        <dt>Tender amount (not the award)</dt><dd>{eur(award.tenderEurExVat)} excluding VAT</dd>
        <dt>Award decision</dt><dd>{award.awardDecision} · <time dateTime={award.decisionDate}>{award.decisionDate}</time></dd>
        <dt>Outcome posted in SardegnaCAT</dt><dd><time dateTime={award.outcomePosted}>{award.outcomePosted}</time></dd>
        <dt>Tender ID</dt><dd>{award.tender}</dd>
      </dl>
      <p>The award does not prove payment, delivery, installation, import, or a continuing trading relationship. It is separate from published findings and downloads.</p>
      <details><summary>Original source and verification</summary>
        <p><a href={award.source.url} target="_blank" rel="noreferrer">SardegnaCAT tender details and award outcome (new tab)</a></p>
        <p>Lot table, tender amount field and outcome row · {award.source.bytes.toLocaleString('en-US')} bytes · SHA-256 <code>{award.source.sha256}</code></p>
      </details>
    </article>
  </section>;
}
