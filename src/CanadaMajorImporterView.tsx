import {AnalyticalTable,useAnalyticalHash,type AnalyticalColumn,type AnalyticalRow} from './analytics/AnalyticalTable';
import {hashRouteCarryParams} from './stago-history/params';
import rawCells from './ca-major-importer-view.json';
import rawLabels from './ca-major-importer-labels.json';
import {canadaImporterParams as keys} from './ca-major-importer-scope';

const variantLabels={'national-6':'National lists · 6-digit category','national-10':'National lists · 10-digit category','reported-origin':'6-digit category by reported origin','national-countries':'All categories · by reported country','national-cities':'All categories · by listed city'} as const;
const variantGrain={'national-6':'HS6','national-10':'HS10','reported-origin':'HS6 by reported origin','national-countries':'By reported country','national-cities':'By listed city'} as const;
type Variant=keyof typeof variantLabels;
type FileCell={year:number;grain:string;sourceUrl:string;available:boolean;resource:string;rows:[string|null,string,string,string,string|null,string|number|null,number][]};
const cells=rawCells as FileCell[];
type Dictionary=[number,number,string,string|number|null,string,[string,string|null,number|null][]];
type Label={name:string|null;sourceUrl:string;locator:string|null};
const labels=new Map<string,Label>((rawLabels as Dictionary[]).flatMap(([year,width,sourceUrl,sheet,,entries])=>
  entries.map(([code,name,row])=>[year+':'+width+':'+code,{name,sourceUrl,
    locator:row===null?null:(sheet===null?'':('Sheet '+sheet+', '))+'row '+row}] as const)));
const years=Array.from({length:13},(_,i)=>String(2024-i));
const columns:AnalyticalColumn[]=[
  {key:'code',label:'Category code',primary:true},{key:'dataYear',label:'Data year'},
  {key:'description',label:'Category as named by ISED'},{key:'descriptionLocator',label:'Description source locator',defaultVisible:false},
  {key:'descriptionUrl',label:'Description source file URL',defaultVisible:false},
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
const codeExamples={
  reagents:[{year:2021,code:'382200'},{year:2023,code:'382219'},{year:2024,code:'382219'}],
  instruments:[{year:2020,code:'9027800090'},{year:2021,code:'9027800090'}],
} as const;
const editionNotice='https://www.cbsa-asfc.gc.ca/publications/cn-ad/cn21-19-eng.html';
const sixDigitSource='https://www.wcoomd.org/-/media/wco/public/global/pdf/topics/nomenclature/instruments-and-tools/hs-nomenclature-2022/table-i_en.pdf?la=en#page=11';
const tenDigitSource='https://www.cbsa-asfc.gc.ca/trade-commerce/tariff-tarif/2022/concordance/conc-10-stats-2022.xlsx';

function EditionContext({grain,query}:{grain:string;query:string}) {
  const reagent=grain==='HS6 by reported origin'&&(!query||['382200','382219'].includes(query));
  const instrument=grain==='HS10'&&query==='9027800090';
  if(!reagent&&!instrument)return null;
  const links=reagent?codeExamples.reagents:codeExamples.instruments;
  const report=reagent?'reported-origin':'national-10';
  const open=(year:number,code:string)=>'#/trade?'+new URLSearchParams({
    q:code,country:'CA',[keys.view]:report,[keys.year]:String(year)
  }).toString();
  return <details className="history-boundary">
    <summary>Why some Canadian codes changed in 2022</summary>
    <p>Canada introduced an <a href={editionNotice}>updated tariff schedule</a> on January 1, 2022.</p>
    {reagent?<p>The 2021 France-group listing uses 382200. The 2023 and 2024 listings use 382219. The
      {' '}<a href={sixDigitSource}>international comparison table</a> shows only partial overlap between these categories;
      the 2022 category-by-origin original remains unavailable.</p>:<p>The older reports list 9027800090. The
      {' '}<a href={tenDigitSource}>Canadian statistical comparison</a> explains the change. An older listing does not establish activity under a later code.</p>}
    <p>Open a filed row: {links.map((l,i)=><span key={l.year}>{i>0?' · ':''}<a href={open(l.year,l.code)}>{l.year} · {l.code}</a></span>)}</p>
    <p>These links do not combine codes, identify an imported product, or establish a shipment.</p>
  </details>;
}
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
  const rowsFor=(selected:FileCell[]):AnalyticalRow[]=>selected.flatMap(c=>c.rows.map(([code,company,city,province,origin,sheet,row])=>{
    const label=code?labels.get(c.year+':'+code.length+':'+code):undefined;
    return {
      id:c.resource+':'+(sheet??'')+':'+row, cells:{code,company,dataYear:c.year,origin,city,province,
        locator:(sheet===null?'':('Sheet '+sheet+', '))+'row '+row,resource:c.resource,sourceUrl:c.sourceUrl,
        description:code?(label?.name??null):null,descriptionLocator:label?.locator??null,descriptionUrl:label?.sourceUrl??null},
      detail:{href:c.sourceUrl,label:'Original ISED list for '+c.year+' · '+(code??origin??city)+' · row '+row},
    };
  }));
  const phrase=query.trim().normalize('NFKC').toLowerCase();
  const lookup=(r:AnalyticalRow)=>!phrase||Object.entries(r.cells).some(([field,value])=>
    !field.toLowerCase().endsWith('url')&&String(value??'').normalize('NFKC').toLowerCase().includes(phrase));
  const matches=rowsFor(scope).filter(lookup);
  const selectHref=(existing:string,key:string,value:string)=>{
    const p=hashRouteCarryParams(existing);
    for(const k of Array.from(p.keys()))if(k.startsWith('at-trade-ca-cid-'))p.delete(k);
    p.delete(key);if(value)p.set(key,value);
    return existing.split('?',1)[0]+(p.size?'?'+p.toString():'');
  };
  const select=(key:string,value:string)=>{location.hash=selectHref(location.hash,key,value);};
  const alternatives=valid&&phrase&&matches.length===0?Object.keys(variantLabels).filter(isVariant).filter(v=>v!==view)
    .flatMap(v=>{
      const count=rowsFor(cells.filter(c=>c.grain===variantGrain[v]&&(!year||String(c.year)===year))).filter(lookup).length;
      return count?[{label:variantLabels[v],href:selectHref(hash,keys.view,v),count}]:[];
    }):[];
  const shown=matches.map(r=>r.cells.code&&r.cells.description===null?{...r,cells:{...r.cells,description:'Not in the annual dictionary'}}:r);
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
    {!byCity&&!byCountry&&<p className="history-boundary">Category names are copied from the same year's ISED dictionary. They are not tariff rulings or names of Stago products.</p>}
    {byCity&&<p className="history-boundary">The reviewed city reports list no exact Stago Canada matches, even though some country and product reports print a city for the company. This is not evidence of no imports or operations.</p>}
    {valid&&<EditionContext grain={grain} query={phrase}/>}
    {!valid&&<p role="status">This link contains an unrecognized or conflicting report filter. Choose a report and data year.</p>}
    {gaps.map(c=><p className="history-boundary" key={c.resource} role="status"><strong>{c.year} original unavailable.</strong> ISED returned an empty <a href={c.sourceUrl}>source file</a>. Results for this report are unknown, not zero.</p>)}
    {!!alternatives.length&&<aside className="history-boundary" aria-label="Matches in other Canadian reports">
      <p>Other reports match this search{year?' for '+year:''}. Choose a report to open it. These matches do not change this view or its export.</p>
      <ul>{alternatives.map(a=><li key={a.href}><a href={a.href}>{a.label}</a>{' · '}{a.count} {a.count===1?'listing':'listings'}</li>)}</ul>
    </aside>}
    {valid&&!unreviewed&&<AnalyticalTable id="trade-ca-cid" title={variantLabels[view]} rows={shown} exportHash={hash}
      columns={byCountry||byCity?columns.filter(c=>c.key!=='code'&&!c.key.startsWith('description')&&(hasOrigin||c.key!=='origin')).map(c=>c.key==='company'?{...c,primary:true}:c):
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
        {c.available&&c.rows.length===0?' · No exact Stago Canada listing':''}
        {!byCity&&!byCountry&&c.rows.length>0&&(()=>{const code=c.rows[0][0];const label=code?labels.get(c.year+':'+code.length+':'+code):undefined;
          return label?<>{' · '}<a href={label.sourceUrl}>{c.year} official category dictionary</a></>:null;})()}</li>)}</ul>
    </details>}
    <p className="history-boundary">Related evidence: <a href="#/organization?country=CA">Canada company history</a>
      {' · '}<a href="#/products?q=Stago&amp;country=CA">Canadian device evidence</a>. These are separate sources, not a match to a particular imported product.</p>
    <p className="history-boundary">Source: Innovation, Science and Economic Development Canada. Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada">Open Government Licence – Canada</a>.</p>
  </section>;
}
