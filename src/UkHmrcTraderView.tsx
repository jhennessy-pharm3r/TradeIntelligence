import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn,type AnalyticalRow} from './analytics/AnalyticalTable';
import {hashRouteCarryParams} from './stago-history/params';
import {ukHmrcParams as keys} from './uk-hmrc-trade-scope';
import rawMonths from './uk-hmrc-trader.json';
import rawControlLabels from './uk-hmrc-control-labels.json';

const companyName='DIAGNOSTICA STAGO UK LTD';
type Direction='import'|'export';
type Cell={month:string;role:Direction;sourceUrl:string;member:string;partial:boolean;rows:[string,number][]};
const cells=rawMonths as Cell[];
const controls=rawControlLabels as unknown as {labels:Record<string,string>; months:[string,string,string,[string,string,number][]][]};
const controlSources=new Map(controls.months.map(([month,url,member])=>[month,{url,member}]));
const controlDescriptions=new Map(controls.months.flatMap(([month,,,codes])=>
  codes.map(([code,key,row])=>[month+':'+code,{label:controls.labels[key],row}] as const)));

const years=[...new Set(cells.map(c=>c.month.slice(0,4)))];
const yearLabel=(month:string)=>month.slice(0,4)+'-'+month.slice(4);
const columns:AnalyticalColumn[]=[
  {key:'commodity',label:'Commodity code',primary:true},
  {key:'month',label:'Source data month'},
  {key:'description',label:'HMRC category description'},
  {key:'company',label:'Company as filed',defaultVisible:false},
  {key:'locator',label:'Original member and row'},
  {key:'sourceUrl',label:'Original trader archive URL',defaultVisible:false},
  {key:'descriptionLocator',label:'Original description member and line',defaultVisible:false},
  {key:'descriptionUrl',label:'Original HMRC category archive URL',defaultVisible:false},
];
const labels={import:'Import listings',export:'Export listings'} as const;
const readParam=(p:URLSearchParams,key:string,allowed:readonly string[],fallback:string)=>{
 const values=[...new Set(p.getAll(key))];
 return !values.length?fallback:values.length===1&&allowed.includes(values[0])?values[0]:null;
};
const isDirection=(role:string|null):role is Direction=>role==='import'||role==='export';

export function UkHmrcTraderView({country,query,releaseId}:{country:string;query:string;releaseId:string}){
  const hash=useAnalyticalHash(),params=hashRouteCarryParams(hash);
  if(country&&country!=='GB')return null;
  if(!country)return <section className="history-workbench" aria-label="UK named company trade evidence">
    <h2>UK named company trade evidence</h2><p>Review the filed monthly commodity codes for Diagnostica Stago UK.</p>
    <a href="#/trade?country=GB">Open UK trade listings</a>
  </section>;
  const role=readParam(params,keys.role,['import','export'],'import');
  const year=readParam(params,keys.year,years,'');
  const scopeValid=isDirection(role)&&year!==null;
  const reviewed=scopeValid?cells.filter(c=>c.role===role&&(!year||c.month.slice(0,4)===year)):[];
  const term=query.trim().normalize('NFKC').toLowerCase();
  const rows:AnalyticalRow[]=reviewed.flatMap(c=>c.rows.flatMap(([code,row])=>{
    const source=controlSources.get(c.month);
    const description=controlDescriptions.get(c.month+':'+code);
    if(term&&![code,yearLabel(c.month),companyName,description?.label??''].some(x=>x.normalize('NFKC').toLowerCase().includes(term)))return [];
    return [{id:c.role+':'+c.month+':'+code,
      cells:{commodity:code,month:yearLabel(c.month),company:companyName,locator:c.member+' · row '+row,sourceUrl:c.sourceUrl,
        description:description?.label??null,descriptionLocator:description&&source?source.member+' · line '+description.row:null,
        descriptionUrl:description&&source?source.url:null},
      detail:{href:c.sourceUrl,label:'Original HMRC '+yearLabel(c.month)+' '+code+' · row '+row},
    }];
  }));
  const change=(key:string,value:string)=>{
    const h=location.hash,p=hashRouteCarryParams(h);
    for(const k of [...p.keys()])if(k.startsWith('at-trade-uk-hmrc-'))p.delete(k);
    p.delete(key);if(value)p.set(key,value);
    location.hash=h.split('?',1)[0]+(p.size?'?'+p:'');
  };
  return <section className="history-workbench uk-hmrc-reader" aria-label="UK named company trade listings">
    <div className="history-head"><div><p className="kicker">TRADE INTELLIGENCE · UK PUBLIC RECORDS</p>
      <h2>UK trade listings for Diagnostica Stago</h2>
      <p>HMRC published these commodity codes under {companyName}. A listing tells you which code was reported for a month. It does not identify a shipment, a Stago product, quantity, value, counterparty or route.</p></div></div>
    <div className="history-filters">
      <label>UK trade direction<select value={role??'invalid'} onChange={e=>change(keys.role,e.currentTarget.value)}>
        {role===null&&<option value="invalid" disabled>Choose a direction</option>}
        {Object.entries(labels).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>UK data year<select value={year??'invalid'} onChange={e=>change(keys.year,e.currentTarget.value)}>
        {year===null&&<option value="invalid" disabled>Choose a valid year</option>}
        <option value="">All reviewed months</option>{years.map(y=><option key={y}>{y}</option>)}
      </select></label>
    </div>
    <p className="history-boundary">Original coverage: January 2016 through September 2026. The UK is the reporting country, not a known origin or destination.
      The public reports gained Great Britain businesses trading with the EU from 2022 for imports and 2021 for exports. Do not read the change as trade growth.</p>
    {reviewed.some(c=>c.partial)&&<p role="status" className="history-boundary">December 2017 includes one filed eight-digit import listing and one unresolved shorter code. Only the eight-digit listing is counted. HMRC sometimes publishes only a two-digit chapter; the actual underlying category is unknown.</p>}
    {!scopeValid&&<p role="status">This link contains an unrecognized or conflicting report filter. Choose a direction and data year.</p>}
    {scopeValid&&<AnalyticalTable id="trade-uk-hmrc" title={'UK '+labels[role].toLowerCase()} rows={rows} columns={columns} exportHash={hash}
      facets={[{key:'month',label:'Source month'}]}
      scope={{cohort:'supporting',grain:'One published HMRC company, direction, month and eight-digit code listing',releaseId,
        context:{reportDirection:role,dataYear:year||'2016–2026',country:'GB',pageSearchApplied:!!term},
        limit:'Counts describe monthly category listings. A missing listing does not establish zero activity.'}}
      empty="No matching company listing in these reviewed files. That does not establish no trade."/>}
    {scopeValid&&<details className="history-boundary">
      <summary>Original HMRC category descriptions</summary>
      <p>HMRC's original description is matched by the exact code and data month. It describes the category, not what Stago shipped.</p>
      <p>Use the table's column options to show the original description file and line for each listing. Those are separate from the trader's original row.</p>
      <ul>{Array.from(new Set(rows.map(r=>r.cells.descriptionUrl?r.cells.month:null))).filter(Boolean).map(v=>{
        const m=String(v).replace('-',''), src=controlSources.get(m);
        return src&&<li key={m}><a href={src.url}>Original HMRC category archive for {String(v)}</a>{' · '+src.member}</li>;
      })}</ul>
    </details>}
    {scopeValid&&<details className="history-boundary">
      <summary>Original monthly files checked</summary>
      <ul>{reviewed.map(c=><li key={c.month}><a href={c.sourceUrl}>{yearLabel(c.month)} archive</a>
        {' · '}{c.member}{c.rows.length===0?' · No exact company listing':c.partial?' · One unresolved shorter code':''}</li>)}</ul>
    </details>}
    <p className="history-boundary"><a href="#/organization?country=GB">UK company evidence</a> is a separate source. It does not identify a trading relationship or shipment.</p>
    <p className="history-boundary">Source: <a href="https://www.uktradeinfo.com/trade-data/latest-bulk-data-sets">HMRC UK Trade Info</a>. Contains public sector information licensed under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>.</p>
  </section>;
}
