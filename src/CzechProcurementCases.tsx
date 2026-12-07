import {routeHref,type Route} from './model';
import cases from './organization-procurement/czech-brno-ivancice-cases.json' with {type:'json'};

const normalize=(v:string)=>v.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ');
const registerUrl=(id:string)=>'https://smlouvy.gov.cz/smlouva/'+id;
export function selectCzechProcurementCases(route:Route){
  if(!['organization','products'].includes(route.page)||route.record||(route.jurisdiction&&route.jurisdiction!=='CZ'))return [];
  const q=normalize(route.q);
  if(!q)return route.jurisdiction==='CZ'?cases:[];
  return cases.filter(c=>[c.key,c.hospital,c.hospitalId,c.counterparty,c.counterpartyId,c.model,c.contractReference??'',
    ...c.filings.flatMap(f=>[f.version,f.native])].map(normalize).includes(q));
}
export function CzechProcurementCases({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
  const selected=selectCzechProcurementCases(route);
  if(selected.length===0)return null;
  return <section className="ledger" aria-labelledby="cz-procurement-cases">
    <p className="kicker">CZECHIA · SUPPORTING PROCUREMENT EVIDENCE</p>
    <h2 id="cz-procurement-cases">Brno and Ivančice contract records</h2>
    <p>One analyzer case and its amendment are kept separate from a supplies order. These records are not in published findings or downloads.</p>
    {selected.map(c=><article key={c.key} aria-labelledby={'cz-contract-'+c.key}>
      <h3 id={'cz-contract-'+c.key}>{c.hospital}: {c.model}</h3>
      <p>The register names {c.hospital} and {c.counterparty}. {c.key==='brno'
        ?'The original filing describes one analyzer. The second filing is an amendment to that same case, not a second analyzer.'
        :'The order is for supplies to use with the STA Compact Max, not the Max 3. It is not a purchase of the analyzer.'}</p>
      <p>Reported amount: <strong>CZK {c.filedCzkExcludingVat.toLocaleString('en-US')} excluding VAT</strong>. {c.key==='brno'
        ?'Both filings repeat this same amount; it is shown once. No transaction type, payment, delivery or installation is confirmed by these metadata.'
        :'This is an order value, not payment, delivery or an import.'}</p>
      <ul>{c.filings.map(f=><li key={f.version}><a href={registerUrl(f.version)} target="_blank" rel="noreferrer">{f.role} {f.version} (new tab)</a>
        {' '}· published <time dateTime={f.published}>{f.published.slice(0,10)}</time>{f.parent?<> · references native case <a href={href({...route,q:f.parent,jurisdiction:'CZ'})}>{f.parent}</a></>:null}</li>)}</ul>
    </article>)}
  </section>;
}
