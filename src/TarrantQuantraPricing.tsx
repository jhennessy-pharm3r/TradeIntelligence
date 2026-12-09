import type {Route} from './model';
import {CookCountyQuantra} from './CookCountyQuantra';
import {VaQuantraAward} from './VaQuantraAward';
import evidence from './organization-procurement/tarrant-quantra-pricing.json' with {type:'json'};

const sourceLabel:Record<string,string>={
  'committee-agenda':'Committee agenda',
  'board-agenda':'Board agenda',
  'board-minutes':'Approved board action in the minutes'
};
const query=(v:string)=>v.trim().toLowerCase().replace(/\s+/g,' ');
const matched=new Set([evidence.id,evidence.buyer,evidence.buyerAlias,evidence.productLine].map(query));
const amount=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});

export function TarrantQuantraPricing({route}:{route:Route}){
  return <><CookCountyQuantra route={route}/><VaQuantraAward route={route}/><TarrantCountyBoardApproval route={route}/></>;
}

function TarrantCountyBoardApproval({route}:{route:Route}){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='US')||!matched.has(query(route.q)))return null;
  return <section className="ledger" aria-labelledby="tarrant-quantra-title">
    <p className="kicker">UNITED STATES · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="tarrant-quantra-title">Tarrant County: board-approved Quantra pricing</h2>
    <p>On <time dateTime={evidence.approved}>May 8, 2025</time>, the {evidence.buyer} board approved a bid exemption and a pricing agreement with {evidence.counterparty}. Reference {evidence.id} covers reagents and service for Quantra analyzers.</p>
    <p>Amount listed for the agreement: <strong>{amount.format(evidence.amountUsd)} over {evidence.termYears} years</strong>. The board minutes report approval, not signing, actual spending, delivery or installation. They do not identify a cartridge, catalog number, operating site or shipment.</p>
    <details>
      <summary>Original records: agenda and approved action</summary>
      <p>The April committee agenda and May board agenda are steps leading to the same approval, not additional agreements.</p>
      <ul>{evidence.sources.map(s=><li key={s.role}><a href={s.url} target="_blank" rel="noreferrer">{sourceLabel[s.role]} (new tab)</a> · <time dateTime={s.date}>{s.date}</time> · page {s.page}, {s.locator}</li>)}</ul>
    </details>
    <p>This evidence is separate from published counts and downloads. It does not establish a current trading relationship.</p>
  </section>;
}
