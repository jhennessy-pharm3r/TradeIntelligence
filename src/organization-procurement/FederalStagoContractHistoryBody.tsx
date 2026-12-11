import {useState} from 'react';
import data from '../../lanes/g-j-ca-federal-stago-contract-reader/runtime.json';
import './federal-stago-contract-history.css';

type Source={url:string;sha256:string};
type WebRecord={printedHeading:string;expiryDate:string|null;source:Source;labelAsPrinted?:string};
type Witness={source:string;record:number};
type Fields={
  procurement:string|null;solicitation:string|null;publicationDate:string|null;awardDate:string|null;amendmentDate:string|null;
  starts:string|null;ends:string|null;recordAmount:string|null;reportedTotal:string|null;currency:string|null;
  instrument:string|null;activity:string|null;status:string|null;supplier:string|null;buyer:string|null;
  contractingOrganization:string|null;webRecord?:WebRecord;
};
type Revision={revision:string;sourceTitles:string[];fields:Fields;locators:Witness[]};
type Award={heading?:string;title?:string;locator:string;source:Source};
type Contract={id:string;label:string;awardNotice:Award|null;revisions:Revision[]};
const cases:readonly Contract[]=data.cases;
const packages:Readonly<Record<string,{resourceName:string;url:string;sha256:string}>>=data.sources;
const norm=(x:string)=>x.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const money=(v:string,c:string|null)=>{
 const n=Number(v); if(!c||!Number.isFinite(n))return v;
 return c+' '+new Intl.NumberFormat('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
};
const SourceLink=({source,label}:{source:Source;label:string})=><a href={source.url} target="_blank" rel="noreferrer">{label}</a>;
const DatePair=({name,value}:{name:string;value:string|null})=>value?<><dt>{name}</dt><dd><time dateTime={value}>{value}</time></dd></>:null;
const TextPair=({name,value}:{name:string;value:string|null})=>value?<><dt>{name}</dt><dd>{value}</dd></>:null;

function ReadContract({record}:{record:Contract}){
 return <>
  {record.label!==record.id&&<p><strong>{record.label}</strong></p>}
  {record.awardNotice&&<p><SourceLink source={record.awardNotice.source} label="Open the linked CanadaBuys award notice"/>{(record.awardNotice.heading??record.awardNotice.title)!==record.label&&<> · <span>{record.awardNotice.heading??record.awardNotice.title}</span></>}
  <br/><small>Original SHA-256 <code>{record.awardNotice.source.sha256}</code></small></p>}
  <p>This is one contract number with {record.revisions.length} {record.revisions.length===1?'published version':'published versions'}. An amendment is not a new contract. These records don’t establish payments, delivery, installation, shipment, or a current supplier relationship.</p>
  {record.id==='W6369-19A026/001/PV'&&<p>The publisher reports CAD 0.00 for this standing offer. That does not mean no purchases were made. An order placed under the standing offer would be a separate record.</p>}
  {record.id==='W7702-206189/001/CAL'&&<p>The original and later versions show their own amounts and a separately reported total. The repair notice does not identify an exact analyzer model or confirm completed work.</p>}
  {[...record.revisions].reverse().map((row,index)=>{
   const f=row.fields;
   return <details className="catalogue-reader" key={row.revision} open={index===0?true:undefined}>
    <summary>Version {row.revision}{f.amendmentDate?' · amendment dated '+f.amendmentDate:f.awardDate?' · award dated '+f.awardDate:''}</summary>
    <dl>
     <TextPair name="Supplier as filed" value={f.supplier}/>
     <TextPair name="Buying organization" value={f.buyer}/>
     <TextPair name="Contracting organization" value={f.contractingOrganization}/>
     <TextPair name="Instrument type in download" value={f.instrument}/>
     <TextPair name="Activity in download" value={f.activity}/>
     <TextPair name="Status as filed, not current status" value={f.status}/>
     <DatePair name="Award date" value={f.awardDate}/>
     <DatePair name="Amendment date" value={f.amendmentDate}/>
     <DatePair name="Publication date in download" value={f.publicationDate}/>
     <DatePair name="Contract start in download" value={f.starts}/>
     <DatePair name="Contract end in download" value={f.ends}/>
     <TextPair name="Amount on this record" value={f.recordAmount===null?null:money(f.recordAmount,f.currency)}/>
     <TextPair name="Separately reported contract total" value={f.reportedTotal===null?null:money(f.reportedTotal,f.currency)}/>
    </dl>
    {f.webRecord&&<p><SourceLink source={f.webRecord.source} label={'Open CanadaBuys history version '+row.revision}/> · {f.webRecord.printedHeading}
     {f.webRecord.labelAsPrinted==='Amendment value'&&f.activity==='Original'&&<><br/>The web page labels the amount “Amendment value,” but the download identifies this version as the original contract and gives no amendment date.</>}
     <br/><small>Original SHA-256 <code>{f.webRecord.source.sha256}</code></small></p>}
    <details><summary>Original download records ({row.locators.length})</summary>
     <ul>{row.locators.map(w=>{
      const p=packages[w.source];if(!p)return null;
      return <li key={w.source+':'+w.record}><SourceLink source={p} label={p.resourceName}/> · logical record {w.record}<br/><small>Original SHA-256 <code>{p.sha256}</code></small></li>;
     })}</ul>
    </details>
   </details>;
  })}
  <p>Source: <a href={data.officialCatalogue} target="_blank" rel="noreferrer">CanadaBuys contract history</a> · <a href={data.licenceUrl} target="_blank" rel="noreferrer">{data.licence}</a>.</p>
 </>;
}

export default function FederalStagoContractHistoryBody({exact,open,existing,destination}:{exact:string|null;open:(id:string)=>string;existing:string;destination:string}){
 const [query,setQuery]=useState('');
 const record=exact?cases.find(c=>c.id===exact):undefined;
 if(record)return <ReadContract record={record}/>;
 const input=norm(query);
 const results=cases.filter(c=>!input||[c.id,c.label,...c.revisions.flatMap(r=>[r.fields.solicitation,r.fields.procurement,r.fields.buyer,...r.sourceTitles])].some(s=>s&&norm(s).includes(input)));
 return <>
   <p>Browse {data.scope.newCaseCards} contract histories that name Stago Canada. The original and amendments stay together under one contract number.</p>
   <p>The reviewed files list {data.scope.contracts} contracts, including <a href={existing}>the 2017 analyzer award already documented in this app</a>. That award is not counted again below.</p>
   <div className="federal-stago-procurement-filter"><label htmlFor="canadabuys-procurement-filter">Find a federal Stago Canada contract</label>
    <input id="canadabuys-procurement-filter" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Contract number, buyer or title"/></div>
   <p role="status">{results.length} {results.length===1?'contract':'contracts'} in view</p>
   {results.length?<ul className="records">{results.map(c=><li key={c.id}><a href={open(c.id)} data-finding-opener={'canadabuys:contract:'+c.id} data-finding-destination={destination}>
    <div><small>CanadaBuys</small><strong>{c.label}</strong><small>{c.revisions.length} {c.revisions.length===1?'version':'versions'}</small></div>
    {c.label!==c.id&&<span>{c.id}</span>}
   </a></li>)}</ul>:<p className="empty">No reviewed federal records match this search.</p>}
   <p>CanadaBuys coverage is not a list of payments, shipments, or all public purchases from Stago Canada.</p>
 </>;
}
