import type {Route} from './model';
import {selectQuantraLabEvidence,type LabEvidence} from './quantra-laboratory-evidence';

const types={scope:'Published laboratory scope','reported-use':'Hospital-reported use and separate scope','reported-program':'Hospital-reported program count','withdrawn-study':'Withdrawn study · no participants','published-study':'Published study'} as const;
const countries={FR:'France',EE:'Estonia',GB:'United Kingdom',CH:'Switzerland',US:'United States',JP:'Japan',NL:'Netherlands',BE:'Belgium'} as const;
const dateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
const monthFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',month:'long',year:'numeric'});
function EvidenceDate({value}:{value:string}){
 const isMonth=value.length===7;
 const date=new Date((isMonth?value+'-01':value)+'T00:00:00Z');
 return <time dateTime={value}>{(isMonth?monthFormat:dateFormat).format(date)}</time>;
}

export function LaboratoryEvidenceLedger({rows,id,kicker,title,description}:{
 rows:readonly LabEvidence[];id:string;kicker:string;title:string;description:string;
}){
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby={id}>
  <p className="kicker">{kicker}</p>
  <h2 id={id}>{title}</h2>
  <p>{description}</p>
  <div className="catalogue-reader">
  {rows.map(row=><article key={row.id} aria-label={row.title}>
   <p className="kicker">{countries[row.country]} · {types[row.kind]}</p>
   <h3>{row.title}</h3>
   <p>{row.observation}</p><p>{row.boundary}</p>
   <details><summary>Dates and sources: {row.title}</summary>
    <dl>{row.dates.map(d=><div key={d.label}><dt>{d.label}</dt><dd><EvidenceDate value={d.value}/></dd></div>)}</dl>
    <ul>{row.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>
   </details>
  </article>)}
  </div>
 </section>;
}

export function QuantraLaboratoryEvidence({route}:{route:Route}){
 return <LaboratoryEvidenceLedger rows={selectQuantraLabEvidence(route)}
  id="quantra-laboratory-evidence-title" kicker="QUANTRA · SUPPORTING PRODUCT EVIDENCE"
  title="Quantra laboratory and study evidence"
  description="Laboratory scopes, hospital reports, published studies and withdrawn studies answer different questions. None of these records verifies a purchase, shipment or Stago-operated facility. They are separate from published findings and downloads."/>;
}
