import {routeHref,type Route} from './model';
import {selectIkemSthemo} from './organization-procurement/czech-ikem-sthemo';
import {SthemoFundingAndFramework} from './SthemoFundingAndFramework';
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
function BrnoIvanciceProcurementCases({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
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


function IkemSthemoPurchase({route}:{route:Route}){
 const c=selectIkemSthemo(route);
 if(!c)return null;
 const amount=(value:number)=>'CZK '+value.toLocaleString('en-US');
 return <section className="ledger" aria-labelledby="cz-ikem-sthemo-title">
  <p className="kicker">CZECHIA · SUPPORTING PROCUREMENT EVIDENCE</p>
  <h2 id="cz-ikem-sthemo-title">IKEM: sthemO 301 purchase contract</h2>
  <p><strong>{c.buyer}</strong> signed a contract with <strong>{c.seller}</strong> for one {c.model} analyzer. The contract names {c.manufacturer} as the manufacturer. This is the supplier for this contract, not an importer or evidence of another relationship.</p>
  <p>Concluded <time dateTime={c.concluded}>27 January 2025</time>; published <time dateTime={c.published}>28 January 2025</time>. The analyzer contract states <strong>{amount(c.instrument.exclVat)} excluding VAT</strong> ({amount(c.instrument.inclVat)} including VAT). A separate supplies contract reports {amount(c.supplies.exclVat)} excluding VAT; this amount is not included in the analyzer price.</p>
  <p>The annex prints <strong>{c.annexCode}</strong>. Other source documents disagree on the model-to-code mapping, so this literal is used only for this Czech contract. It does not establish a universal catalogue number or a UDI-DI.</p>
  <p>Neither contract verifies delivery, installation, payment or import. These records do not change published findings or downloads.</p>
  <details className="catalogue-reader"><summary>Original IKEM records</summary><ul>
    <li><a href={c.instrument.url} target="_blank" rel="noreferrer">Analyzer contract {c.instrument.version}</a></li>
    <li><a href={c.instrument.scopeUrl} target="_blank" rel="noreferrer">Contract attachment, page 2: analyzer and manufacturer</a></li>
    <li><a href={c.instrument.annexUrl} target="_blank" rel="noreferrer">Annex 1, page 11: exact catalogue string</a></li>
    <li><a href={c.supplies.url} target="_blank" rel="noreferrer">Separate supplies contract {c.supplies.version}</a></li>
  </ul></details>
 </section>;
}

export function CzechProcurementCases({route,href=routeHref}:{route:Route;href?:(r:Route)=>string}){
 return <><BrnoIvanciceProcurementCases route={route} href={href}/><IkemSthemoPurchase route={route}/><SthemoFundingAndFramework route={route}/></>;
}
