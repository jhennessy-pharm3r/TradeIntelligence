import first from '../lanes/j-i-ca-us-historical-recall-reader/runtime.json';
import supplements from '../lanes/j-i-ca-us-ddi-antixa-reader/runtime.json';
import laterDdi from '../lanes/j-i-ddi-fda-dated-lots-reader/runtime.json';
import {routeHref,type Route} from './model';

type QueryRow={label:string;ref:string};
type Case={
 id:string;
 canada:{dateStarted:string;sourceProductRows:{reportedLabel:string;catalogueAsPrinted:string}[]};
 fda:{id:string;reference:string;dates:{'Date Initiated by Firm':string}}[];
};
type Result={
 id:string;heading:string;label:string;references:string;date:string;
 authority:'Health Canada'|'U.S. FDA'|'Canada–U.S. comparison';
};
const cases:Case[]=[...first,...supplements];
const exactCaseIds=new Set([...cases.flatMap(c=>[c.id,...c.fda.map(f=>f.id)]),laterDdi.id]);
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[®™]/g,'').replace(/[\s\u2010-\u2015-]+/g,' ').trim();
const broad=new Set(['recall','recalls','historical recall','historical recalls','recall comparisons','safety notices']);
const nicknames:Readonly<Record<string,readonly string[]>>={
 [laterDdi.reference]:['D-Di','STA Liatest D-Di'],
 '00311US':['Anti-Xa','AntiXa','STA Liquid Anti-Xa'],
};
function matches(q:string,entries:QueryRow[]){
 return broad.has(q)||entries.some(e=>[e.label,e.ref,...(nicknames[e.ref]??[])].some(s=>normalize(s)===q));
}

export function historicalRecallSearch(route:Route):Result[]{
 if((route.page!=='products'&&route.page!=='regulation')||route.record||!['','CA','US'].includes(route.jurisdiction))return [];
 const q=normalize(route.q);
 if(!q||exactCaseIds.has(route.q.trim().toUpperCase()))return [];
 const rows:Result[]=[];
 for(const item of cases){
   const reports=item.canada.sourceProductRows;
   const canadian=reports.map(r=>({label:r.reportedLabel,ref:r.catalogueAsPrinted}));
   const us=item.fda.map(r=>({label:canadian.find(c=>c.ref===r.reference||c.ref===r.reference.replace(/^0+/,''))?.label??canadian[0].label,ref:r.reference}));
   if(route.jurisdiction==='US'){
    item.fda.forEach((record,i)=>{
     const usRow=us[i];
     if(!matches(q,[usRow]))return;
     rows.push({id:record.id,heading:'ca-us-historical-recall-title',label:usRow.label,references:usRow.ref,
       date:record.dates['Date Initiated by Firm'],authority:'U.S. FDA'});
    });
   }else{
    const isCa=route.jurisdiction==='CA';
    const matching=(isCa?canadian:[...canadian,...us]).filter(row=>matches(q,[row]));
    if(!matching.length)continue;
    const labels=[...new Set(matching.map(r=>r.label))];
    const refs=[...new Set(matching.map(r=>r.ref))];
    rows.push({id:item.id,heading:'ca-us-historical-recall-title',label:labels.join('; '),
      references:refs.join(', '),date:item.canada.dateStarted,authority:isCa?'Health Canada':'Canada–U.S. comparison'});
   }
 }
 if(route.jurisdiction!=='CA'&&matches(q,[{label:'STA Liatest D-Di',ref:laterDdi.reference}])){
   rows.push({id:laterDdi.id,heading:'later-ddi-fda-title',label:'STA Liatest D-Di',references:laterDdi.reference,
     date:laterDdi.initiated,authority:'U.S. FDA'});
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}

export function HistoricalRecallSearch({route,href=routeHref}:{route:Route;href?:(target:Route)=>string}){
 const results=historicalRecallSearch(route);
 if(!results.length)return null;
 return <section className="ledger historical-recall-search" aria-labelledby="historical-recall-search-title">
  <p className="kicker">SUPPORTING SAFETY EVIDENCE</p>
  <h2 id="historical-recall-search-title">Historical recall matches</h2>
  <p>Open a dated record to see what each regulator reported. These links are separate from published finding counts.</p>
  <ul className="records">{results.map(row=><li key={row.id}>
   <a data-finding-opener={'recall-search:'+row.id} data-finding-destination={row.heading} href={href({...route,q:row.id,record:''})}>
    <div><small>{row.authority} · {row.authority==='U.S. FDA'?'Firm initiated':'Canada start'} <time dateTime={row.date}>{row.date}</time></small>
    <strong>{row.label}</strong><small>Catalogue reference as printed: {row.references}</small></div><span>{row.id} ↗</span>
   </a>
  </li>)}</ul>
 </section>;
}
