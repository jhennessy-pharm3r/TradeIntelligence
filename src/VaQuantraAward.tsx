import type {Route} from './model';
import evidence from './organization-procurement/va-quantra-award.json' with {type:'json'};

const normalize=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ');
const exact=new Set([evidence.case,evidence.samId,'Quantra','San Francisco VA','VA San Francisco Health Care System'].map(normalize));
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const dates=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const date=(iso:string)=>dates.format(new Date(iso));

export function VaQuantraAward({route}:{route:Route}){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='US')||!exact.has(normalize(route.q)))return null;
  const {period,publicationAmounts:amounts}=evidence;
  return <section className="ledger" aria-labelledby="va-quantra-award-title">
    <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="va-quantra-award-title" tabIndex={-1}>VA Quantra supplies and service: one award, one option exercised</h2>
    <p>{evidence.contractingOffice} awarded {evidence.case} to {evidence.listedRecipient}. The notice identifies the San Francisco VA in its title. The award covers Quantra supplies and service, not a confirmed equipment purchase.</p>
    <p><strong>{usd.format(amounts.obligatedUSD)} committed</strong> through the base award and first option. The amount if all options are exercised is {usd.format(amounts.allOptionsUSD)}. These figures are not amounts paid.</p>
    <p>The recorded term is <time dateTime={period.start}>{date(period.start)}</time> through <time dateTime={period.currentEnd}>{date(period.currentEnd)}</time>. If all options are exercised, the award could run through <time dateTime={period.potentialEnd}>{date(period.potentialEnd)}</time>.</p>
    <details>
      <summary>Original records and award history</summary>
      <ul>{evidence.actions.map(a=><li key={a.modification}><time dateTime={a.date}>{date(a.date)}</time> · {a.modification==='0'?'Initial award':a.modification==='P00002'?'First option exercised':'Administrative change'} · {a.modification==='0'?'Original action':a.modification} · {a.obligationUSD?usd.format(a.obligationUSD)+' committed':'No new funds committed'}</li>)}</ul>
      <ul>
        <li><a href={evidence.sources.sam} target="_blank" rel="noreferrer">SAM award notice (new tab)</a> · {evidence.samId}</li>
        <li><a href={evidence.sources.profile} target="_blank" rel="noreferrer">USAspending award and transaction history (new tab)</a> · {evidence.case}</li>
      </ul>
      <p>SAM leaves the place of performance blank; USAspending lists Durham, North Carolina. Neither field verifies where equipment is installed or used.</p>
    </details>
    <details>
      <summary>What the VA reported about where Quantra was used</summary>
      <p>Two VA documents say the {evidence.historicalUse.facility}’s {evidence.historicalUse.unit} used a VA-owned {evidence.historicalUse.equipment}. This is historical use reported by the VA, separate from the award’s location fields.</p>
      <ul>
        <li><a href={evidence.historicalUse.statement.url} target="_blank" rel="noreferrer">VA statement of work (Word document, new tab)</a> · <time dateTime={evidence.historicalUse.statement.postedUTC}>{date(evidence.historicalUse.statement.postedUTC)}</time> UTC · {evidence.historicalUse.statement.locator}</li>
        <li><a href={evidence.historicalUse.justification.url+'#page=1'} target="_blank" rel="noreferrer">VA sole-source justification (PDF, new tab)</a> · <time dateTime={evidence.historicalUse.justification.postedUTC}>{date(evidence.historicalUse.justification.postedUTC)}</time> UTC · {evidence.historicalUse.justification.locator}, pages {evidence.historicalUse.justification.pages.join(' and ')}</li>
      </ul>
      <p>The documents do not establish installation, delivery, a shipment or whether the analyzer is still in use.</p>
    </details>
    <p>This award stays separate from the Cook County and Tarrant County cases and does not change published counts or downloads.</p>
  </section>;
}
