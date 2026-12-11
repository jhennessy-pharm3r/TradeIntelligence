import {useState} from 'react';
import evidence from '../lanes/g-j-quebec-stago-procurement-reader/runtime.json';
import {routeHref,type Route} from './model';

type Amount={field:string;cad:string};
type Locator={resource:string;row:number;member?:string;releaseId?:string;recordDate?:string|null;tags?:string[]};
type Contract={id:string;statusAsPrinted:string|null;signedDate:string|null;recordedEndDate:string|null;amounts:Amount[]};
type Award={id:string;versions:{sellerNames:string[];awardDate:string|null;awardStatusAsPrinted:string|null;contracts:Contract[];amounts:Amount[];sourceLocators:Locator[]}[]};
type Notice={
 noticeNumber:string;tenderId:string;titles:string[];buyers:string[];supplierNames:string[];sourcePortalUrls:string[];
 dates:{kind:string;date:string}[];awards:Award[];
 legacy:{kind:string;seller:string;date:string|null;publicationDate:string|null;amounts:Amount[];sourceLocators:Locator[]}[];
};
type Package={url:string;file:string;capturedOn:string;sha256:string};
const packages:Readonly<Record<string,Package>>=evidence.sources;
const notices:readonly Notice[]=evidence.notices;
const indexKey='quebec-stago-procurement';
const indexHeading='quebec-procurement-index-title';
const caseHeading='quebec-procurement-notice-title';
const noticeKey=(n:Notice)=>'seao-'+n.noticeNumber;
const norm=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const cad=new Intl.NumberFormat('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});
const Amounts=({rows}:{rows:Amount[]})=><>{rows.map(a=><div key={a.field}><dt>{a.field}</dt><dd>CAD {cad.format(Number(a.cad))}</dd></div>)}</>;

function SourceLocators({rows}:{rows:Locator[]}){
 return <details><summary>Original source records ({rows.length})</summary>
  <ul>{rows.map((row,i)=>{
    const file=packages[row.resource]; if(!file)return null;
    return <li key={row.resource+':'+row.row+':'+(row.member??i)}>
      <a href={file.url} target="_blank" rel="noreferrer">{file.file}</a>
      {row.member&&<> · {row.member}</>} · row {row.row}
      {row.releaseId&&<> · release {row.releaseId}</>}
      {row.recordDate&&<> · register date {row.recordDate}</>}
      {row.tags?.length?<> · {row.tags.join(', ')}</>:null}
      <small> · Original SHA-256 <code>{file.sha256}</code></small>
    </li>;
  })}</ul>
 </details>;
}

function AwardVersions({award}:{award:Award}){
 return <article className="catalogue-reader" aria-labelledby={'seao-award-'+award.id}>
   <h3 id={'seao-award-'+award.id}>Award {award.id}</h3>
   {award.versions.map((v,i)=><details key={i} open={award.versions.length===1?true:undefined}>
    <summary>Reported award details{award.versions.length>1?' '+(i+1):''}</summary>
    <dl>
      <dt>Supplier as reported</dt><dd>{v.sellerNames.join('; ')}</dd>
      {v.awardDate&&<><dt>Award date</dt><dd><time dateTime={v.awardDate}>{v.awardDate}</time></dd></>}
      {v.awardStatusAsPrinted&&<><dt>Reported award status</dt><dd>{v.awardStatusAsPrinted}</dd></>}
      <Amounts rows={v.amounts}/>
    </dl>
    {v.contracts.map(c=><section key={c.id}>
     <h4>Linked contract {c.id}</h4>
     <dl>
      {c.signedDate&&<><dt>Date signed</dt><dd><time dateTime={c.signedDate}>{c.signedDate}</time></dd></>}
      {c.recordedEndDate&&<><dt>Recorded end date</dt><dd><time dateTime={c.recordedEndDate}>{c.recordedEndDate}</time></dd></>}
      {c.statusAsPrinted&&<><dt>Reported contract status</dt><dd>{c.statusAsPrinted}</dd></>}
      <Amounts rows={c.amounts}/>
     </dl>
    </section>)}
    <SourceLocators rows={v.sourceLocators}/>
   </details>)}
 </article>;
}

export function QuebecStagoProcurement({route,href=routeHref}:{route:Route;href?:(target:Route)=>string}){
 const [search,setSearch]=useState('');
 const [limit,setLimit]=useState(10);
 if(route.page!=='organization'||route.record||!['','CA'].includes(route.jurisdiction))return null;
 const q=route.q.trim().toLowerCase();
 const opentab=q===indexKey;
 const notice=notices.find(n=>noticeKey(n)===q);
 const link=(k:string)=>href({...route,q:k,jurisdiction:'CA',record:''});
 if(!opentab&&!notice){
  if(route.jurisdiction!=='CA'||(q&&![norm('Stago Canada'),norm('Stago Canada Ltée')].includes(norm(q))))return null;
  return <p><a href={link(indexKey)} data-finding-opener="seao:index" data-finding-destination={indexHeading}>Review Québec Stago procurement records</a></p>;
 }
 if(notice){
  return <section className="ledger quebec-procurement-case" aria-labelledby={caseHeading}>
    <p className="kicker">SUPPORTING PROCUREMENT EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id={caseHeading} tabIndex={-1}>Québec notice {notice.noticeNumber}</h2>
    <p><a href={link(indexKey)} data-finding-opener={'seao:index:'+notice.noticeNumber} data-finding-destination={indexHeading}>Browse Québec procurement records</a></p>
    {notice.titles.length>0&&<p><strong>{notice.titles[0]}</strong></p>}
    <dl>
      <dt>Tender reference</dt><dd>{notice.tenderId}</dd>
      {notice.buyers.length>0&&<><dt>Buyer names as reported</dt><dd>{notice.buyers.join('; ')}</dd></>}
      <dt>Supplier names as reported</dt><dd>{notice.supplierNames.join('; ')}</dd>
    </dl>
    <p>Award amounts, contract amounts and later updates are different source fields. They do not show payments, imports, installation, or an active relationship today.</p>
    {notice.awards.map(award=><AwardVersions key={award.id} award={award}/>)}
    {notice.legacy.length>0&&<section className="catalogue-reader" aria-labelledby="seao-legacy-notice-fields">
      <h3 id="seao-legacy-notice-fields">Legacy archive entries for this notice</h3>
      <p>These are dated source entries, not additional contracts to add to the JSON award values.</p>
      {notice.legacy.map((row,i)=><details key={i}><summary>{row.kind}{row.date?' · '+row.date:''}</summary>
        <dl><dt>Supplier as reported</dt><dd>{row.seller}</dd>
         {row.date&&<><dt>{row.kind==='Legacy notice award'?'Award date':'Final-contract date field'}</dt><dd><time dateTime={row.date}>{row.date}</time></dd></>}
         {row.publicationDate&&<><dt>Published date in archive</dt><dd><time dateTime={row.publicationDate}>{row.publicationDate}</time></dd></>}
         <Amounts rows={row.amounts}/>
        </dl><SourceLocators rows={row.sourceLocators}/>
      </details>)}
    </section>}
    {notice.sourcePortalUrls.length>0&&<details><summary>Notice links as reported by SEAO</summary>
      <ul>{notice.sourcePortalUrls.map((u,i)=><li key={u}><a href={u} target="_blank" rel="noreferrer">Open SEAO notice link {i+1}</a></li>)}</ul>
    </details>}
    <p>Source: <a href="https://www.donneesquebec.ca/recherche/dataset/systeme-electronique-dappel-doffres-seao" target="_blank" rel="noreferrer">Données Québec, SEAO</a> (<a href="https://www.donneesquebec.ca/licence/#cc-by" target="_blank" rel="noreferrer">CC BY 4.0</a>).</p>
  </section>;
 }
 const query=norm(search);
 const selected=notices.filter(n=>!query||[n.noticeNumber,n.tenderId,...n.titles,...n.buyers,...n.supplierNames,...n.awards.map(a=>a.id)].some(v=>norm(v).includes(query)));
 return <section className="ledger quebec-procurement-index" aria-labelledby={indexHeading}>
   <p className="kicker">SUPPORTING PROCUREMENT EVIDENCE · NOT IN PUBLISHED COUNTS</p>
   <h2 id={indexHeading} tabIndex={-1}>Québec Stago procurement records</h2>
   <p>Browse {evidence.scope.browseNoticeCount} reviewed notices that name Stago as a supplier. This is not a tally of purchases or shipments.</p>
   <p>Archives checked: {evidence.scope.sourceStartYear} to December 6, 2026. Matching old and new records are shown together.</p>
   <div className="quebec-procurement-filter"><label htmlFor="seao-procurement-filter">Find a Québec procurement record</label>
   <input id="seao-procurement-filter" type="search" value={search} onChange={e=>{setSearch(e.target.value);setLimit(10);}} placeholder="Buyer, title or notice ID"/></div>
   <p role="status">{selected.length} {selected.length===1?'notice':'notices'} in view</p>
   {!selected.length?<p className="empty">No reviewed Québec notices match this search.</p>:<ul className="records">
    {selected.slice(0,limit).map(n=><li key={n.noticeNumber}>
      <a href={link(noticeKey(n))} data-finding-opener={'seao:notice:'+n.noticeNumber} data-finding-destination={caseHeading}>
        <div><small>{n.buyers[0]??'Québec SEAO'}</small><strong>{n.titles[0]??('Québec notice '+n.noticeNumber)}</strong>
          {n.dates[0]&&<small>{n.dates[0].kind}: <time dateTime={n.dates[0].date}>{n.dates[0].date}</time></small>}</div>
        <span>SEAO {n.noticeNumber}</span>
      </a>
    </li>)}
   </ul>}
   {selected.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+10)}>Show 10 more notices</button>}
 </section>;
}
