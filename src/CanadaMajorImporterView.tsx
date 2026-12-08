import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn,type AnalyticalRow} from './analytics/AnalyticalTable';
import {hashRouteCarryParams} from './stago-history/params';
import rawCells from './ca-major-importer-view.json';
import {canadaImporterParams as keys} from './ca-major-importer-scope';

const variantLabels={'national-6':'National lists · 6-digit category','national-10':'National lists · 10-digit category','reported-origin':'6-digit category by reported origin','national-countries':'All categories · by reported country','national-cities':'All categories · by listed city'} as const;
const variantGrain={'national-6':'HS6','national-10':'HS10','reported-origin':'HS6 by reported origin','national-countries':'By reported country','national-cities':'By listed city'} as const;
type Variant=keyof typeof variantLabels;
type FileCell={year:number;grain:string;sourceUrl:string;available:boolean;resource:string;rows:[string|null,string,string,string,string|null,string|number|null,number][]};
const cells=rawCells as FileCell[];
const years=Array.from({length:13},(_,i)=>String(2024-i));
const columns:AnalyticalColumn[]=[
  {key:'code',label:'Category code',primary:true},{key:'dataYear',label:'Data year'},
  {key:'company',label:'Company as listed'},{key:'origin',label:'Reported origin group'},
  {key:'city',label:'City as listed',defaultVisible:false},{key:'province',label:'Province as listed',defaultVisible:false},
  {key:'locator',label:'Original locator'},{key:'resource',label:'Open Government resource ID',defaultVisible:false},
  {key:'sourceUrl',label:'Original file URL',defaultVisible:false},
];
function selectedParam(p:URLSearchParams,key:string,allowed:readonly string[],initial:string){
  const values=[...new Set(p.getAll(key))];if(!values.length)return initial;
  return values.length===1&&allowed.includes(values[0])?values[0]:null;
}
const isVariant=(v:string):v is Variant=>Object.hasOwn(variantLabels,v);
const publisher='https://ised-isde.canada.ca/site/ised/en/research-and-business-intelligence/canadian-importers-database';

export function CanadaMajorImporterView({releaseId,country,query}:{releaseId:string;country:string;query:string}){
  const hash=useAnalyticalHash(), params=hashRouteCarryParams(hash);
  if(country&&country!=='CA')return null;
  const view=selectedParam(params,keys.view,Object.keys(variantLabels),'reported-origin');
  const year=selectedParam(params,keys.year,years,'');
  const valid=!!view&&isVariant(view)&&year!==null;
  const grain=valid?variantGrain[view]:'';
  const byCountry=grain==='By reported country', byCity=grain==='By listed city';
  const hasOrigin=grain==='HS6 by reported origin'||byCountry;
  const scope=cells.filter(c=>c.grain===grain&&(!year||String(c.year)===year));
  const gaps=scope.filter(c=>!c.available);
  const records:AnalyticalRow[]=scope.flatMap(c=>c.rows.map(([code,company,city,province,origin,sheet,row])=>({
    id:c.resource+':'+(sheet??'')+':'+row, cells:{code,company,dataYear:c.year,origin,city,province,
      locator:(sheet===null?'':('Sheet '+sheet+', '))+'row '+row,resource:c.resource,sourceUrl:c.sourceUrl},
    detail:{href:c.sourceUrl,label:'Original ISED list for '+c.year+' · '+(code??origin??city)+' · row '+row},
  })));
  const phrase=query.trim().normalize('NFKC').toLowerCase();
  const matches=phrase?records.filter(r=>Object.entries(r.cells).some(([field,value])=>field!=='sourceUrl'&&String(value??'').normalize('NFKC').toLowerCase().includes(phrase))):records;
  const select=(key:string,value:string)=>{
    const existing=location.hash,p=hashRouteCarryParams(existing);
    for(const k of Array.from(p.keys()))if(k.startsWith('at-trade-ca-cid-'))p.delete(k);
    p.delete(key);if(value)p.set(key,value);
    location.hash=existing.split('?',1)[0]+(p.size?'?'+p.toString():'');
  };
  const unreviewed=scope.length>0&&scope.every(c=>!c.available);
  return <section aria-label="Canadian major-importer listings" className="history-workbench">
    <div className="history-head"><div><p className="kicker">TRADE INTELLIGENCE · CANADIAN PUBLIC RECORDS</p>
      <h2>Canadian major-importer listings</h2>
      <p>Canada’s <a href={publisher}>Canadian Importers Database</a> lists Stago Canada in selected product and country reports.
      The reports can include customs brokers and their clients. They do not identify individual shipments, quantities, Stago product models, or the importer of record.</p></div></div>
    <div className="history-filters">
      <label>Report view<select value={view??'invalid'} onChange={e=>select(keys.view,e.currentTarget.value)}>
        {!view&&<option value="invalid" disabled>Choose a report</option>}
        {Object.entries(variantLabels).map(([key,label])=><option value={key} key={key}>{label}</option>)}
      </select></label>
      <label>Canadian data year<select value={year??'invalid'} onChange={e=>select(keys.year,e.currentTarget.value)}>
        {year===null&&<option value="invalid" disabled>Choose a valid year</option>}
        <option value="">All listed years</option>{years.map(y=><option value={y} key={y}>{y}</option>)}
      </select></label>
    </div>
    <p className="history-boundary">Each report uses a different view of the source. Do not add counts across views. The Evidence jurisdiction filter is Canada; it does not filter reported origins. An origin group is not a shipment route.</p>
    {byCountry&&<p className="history-boundary">This country report covers all categories. It has no product codes and does not fill gaps in the category-by-origin report.</p>}
    {byCity&&<p className="history-boundary">The reviewed city reports list no exact Stago Canada matches, even though some country and product reports print a city for the company. This is not evidence of no imports or operations.</p>}
    {!valid&&<p role="status">This link contains an unrecognized or conflicting report filter. Choose a report and data year.</p>}
    {gaps.map(c=><p className="history-boundary" key={c.resource} role="status"><strong>{c.year} original unavailable.</strong> ISED returned an empty <a href={c.sourceUrl}>source file</a>. Results for this report are unknown, not zero.</p>)}
    {valid&&!unreviewed&&<AnalyticalTable id="trade-ca-cid" title={variantLabels[view]} rows={matches} exportHash={hash}
      columns={byCountry||byCity?columns.filter(c=>c.key!=='code'&&(hasOrigin||c.key!=='origin')).map(c=>c.key==='company'?{...c,primary:true}:c):
        columns.filter(c=>hasOrigin||c.key!=='origin')}
      facets={hasOrigin?[{key:'origin',label:'Reported origin group'}]:[]}
      scope={{cohort:'supporting',grain:'One exact Stago Canada row from a single ISED report view',releaseId,
        context:{reportGrain:grain,dataYear:year||'2012–2024',country:'CA',pageSearchApplied:!!phrase},
        limit:'Counts apply to this view only. This is not a customs transaction or a product-level tariff classification.'}}
      empty="No verified listing matches these filters in the reviewed Canadian reports. This does not establish that there were no imports."/>}
    {valid&&<details className="history-boundary">
      <summary>Original files checked for this view</summary>
      <ul>{scope.map(c=><li key={c.resource}><a href={c.sourceUrl}>{c.year} original report</a>
        {' · '}{c.available?'Reviewed':'Unavailable: publisher returned an empty file'}
        {c.available&&c.rows.length===0?' · No exact Stago Canada listing':''}</li>)}</ul>
    </details>}
    <p className="history-boundary">Related evidence: <a href="#/organization?country=CA">Canada company history</a>
      {' · '}<a href="#/products?q=Stago&amp;country=CA">Canadian device evidence</a>. These are separate sources, not a match to a particular imported product.</p>
    <p className="history-boundary">Source: Innovation, Science and Economic Development Canada. Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>.</p>
  </section>;
}
