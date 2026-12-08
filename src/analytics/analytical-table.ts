import {isUkHmrcParam} from '../uk-hmrc-trade-scope.ts';
import {hashRouteCarryParams,isHistoricalParam} from '../stago-history/params.ts';
import {isCanadaImporterParam} from '../ca-major-importer-scope.ts';
import {isSourceCoverageGapId} from './source-coverage-gaps.ts';
import {carryEvidenceRepositoryScope} from './evidence-repository-scope.ts';
import {csvCell} from '../evidence-export.ts';

export type AnalyticalValue = string | number | boolean | null;
export type AnalyticalRow = {
  id: string;
  cells: Readonly<Record<string,AnalyticalValue>>;
  detail?: {href:string; label?:string; openerKey?:string};
};
export type AnalyticalColumn = {key:string; label:string; sortOptionLabel?:string; primary?:boolean; defaultVisible?:boolean};
export type AnalyticalFacet = {key:string; label:string};
export type AnalyticalScope = {
  cohort:'canonical'|'supporting'|'candidate'|'context'; grain:string; releaseId:string;
  context?:Readonly<Record<string,AnalyticalValue>>; limit:string;
};
export type AnalyticalView = {
  search:string; sort:{key:string;direction:'asc'|'desc'}|null; filters:Readonly<Record<string,string>>;
  page:number; pageSize:10|25|50; visible:readonly string[];
};
export const pageSizes=[10,25,50] as const;
export const valueLabel = (value:AnalyticalValue) => value===null?'Not reported':typeof value==='boolean'?(value?'Yes':'No'):String(value);
const cell = (row:AnalyticalRow,key:string):AnalyticalValue => Object.hasOwn(row.cells,key)?row.cells[key]??null:null;
const collator = new Intl.Collator('en',{numeric:true,sensitivity:'base'});
const tie = (a:string,b:string) => a===b?0:a<b?-1:1;
const optionKey = (value:AnalyticalValue) => JSON.stringify(value);
const positive = (value:string|null) => {
  const result=Number(value);
  return Number.isSafeInteger(result)&&result>0?result:1;
};

function inputParams(hash:string) {return new URLSearchParams(hash.split('?',2)[1]);}
const isTradeRoute=(hash:string)=>['#/trade','#trade'].includes(hash.split('?',1)[0]);
const namedTraderTables=new Set(['trade-ca-cid','trade-uk-hmrc']);
const prefix = (id:string) => 'at-'+id+'-';
export function defaultColumns(columns:readonly AnalyticalColumn[]) {
  return columns.filter(c=>c.primary||c.defaultVisible!==false).map(c=>c.key);
}

export function analyticalFacets(rows:readonly AnalyticalRow[],facets:readonly AnalyticalFacet[]) {
  return facets.map(facet=>{
    const options=new Map(rows.map(row=>{
      const value=cell(row,facet.key);
      return [optionKey(value),value] as const;
    }));
    return {...facet,options:Array.from(options,([key,value])=>({key,value,label:valueLabel(value)}))
      .sort((a,b)=>a.value===null?1:b.value===null?-1:collator.compare(a.label,b.label)||tie(a.key,b.key))};
  });
}

export function parseAnalysisView(hash:string,id:string,columns:readonly AnalyticalColumn[],
  facets:ReturnType<typeof analyticalFacets>):AnalyticalView {
  const p=namedTraderTables.has(id)&&isTradeRoute(hash)?hashRouteCarryParams(hash):inputParams(hash), key=prefix(id);
  const sortKey=p.get(key+'sort');
  const direction=p.get(key+'direction');
  const size=p.get(key+'size');
  const shown=p.has(key+'columns')?new Set(p.get(key+'columns')?.split(',')):new Set(defaultColumns(columns));
  const visible=columns.filter(c=>c.primary||shown.has(c.key)).map(c=>c.key);
  return {
    search:(p.get(key+'search')??'').trim().slice(0,160),
    sort:sortKey&&(direction==='asc'||direction==='desc')&&columns.some(c=>c.key===sortKey)?{key:sortKey,direction}:null,
    filters:Object.fromEntries(facets.flatMap(f=>{
      const value=p.get(key+'f-'+f.key);
      return value!==null&&f.options.some(o=>o.key===value)?[[f.key,value]]:[];
    })),
    page:positive(p.get(key+'page')),pageSize:size==='10'?10:size==='50'?50:25,
    visible:visible.length?visible:defaultColumns(columns),
  };
}

export function analysisViewHref(hash:string,id:string,view:AnalyticalView,columns:readonly AnalyticalColumn[]) {
  const request=hash.split('?',2)[0], key=prefix(id);
  // Both Trade tables must keep the same complete report criteria as the
  // supporting reader, even when an unrelated parameter contains a literal '?'.
  const p=isTradeRoute(hash)&&(id==='trade-fda-refusals'||namedTraderTables.has(id))?hashRouteCarryParams(hash):inputParams(hash);
  for(const name of Array.from(p.keys()))if(name.startsWith(key))p.delete(name);
  if(view.search.trim())p.set(key+'search',view.search.trim().slice(0,160));
  if(view.sort) {p.set(key+'sort',view.sort.key);p.set(key+'direction',view.sort.direction);}
  for(const [name,value] of Object.entries(view.filters).sort(([a],[b])=>tie(a,b)))if(value)p.set(key+'f-'+name,value);
  if(view.page>1)p.set(key+'page',String(view.page));
  if(view.pageSize!==25)p.set(key+'size',String(view.pageSize));
  if(view.visible.join(',')!==defaultColumns(columns).join(','))p.set(key+'columns',view.visible.join(','));
  const target=request+(p.size?'?'+p.toString():'');
  // Table controls cannot silently remove a malformed Evidence scope.
  return carryEvidenceRepositoryScope(target,hash);
}

// Inside-app drill-through carries only the current table namespace. Exported links are sanitized separately.
export function carryAnalysisParams(href:string,currentHash:string,id?:string) {
  if(!/^#\/[a-z]+(?:\?|$)/.test(href))return href;
  const p=hashRouteCarryParams(href);
  const copiedHistoryParams=new Set<string>();
  for(const [name,value] of hashRouteCarryParams(currentHash)){
    if(!(id?name.startsWith(prefix(id)):name.startsWith('at-')))continue;
    // An unrelated analytical or Atlas change must not resolve a source filter conflict.
    if(isHistoricalParam(name)||(isTradeRoute(href)&&(isCanadaImporterParam(name)||isUkHmrcParam(name)))){
      if(!copiedHistoryParams.has(name)){p.delete(name);copiedHistoryParams.add(name);}
      p.append(name,value);
    }else p.set(name,value);
  }
  return href.split('?',2)[0]+(p.size?'?'+p.toString():'');
}

export function analyticalSelection(rows:readonly AnalyticalRow[],columns:readonly AnalyticalColumn[],view:AnalyticalView) {
  const q=view.search.trim().toLowerCase();
  const searchKeys=columns.map(c=>c.key);
  const filters=Object.entries(view.filters).filter(([,v])=>v);
  const filtered=rows.filter(row=>
    (!q||row.id.toLowerCase().includes(q)||searchKeys.some(key=>{
      const value=cell(row,key);return value!==null&&String(value).toLowerCase().includes(q);
    }))&&filters.every(([key,value])=>optionKey(cell(row,key))===value));
  const sort=view.sort;
  if(sort)filtered.sort((a,b)=>{
    const av=cell(a,sort.key),bv=cell(b,sort.key);
    if(av===null||bv===null)return av===bv?tie(a.id,b.id):av===null?1:-1;
    const cmp=typeof av==='number'&&typeof bv==='number'?av-bv:collator.compare(valueLabel(av),valueLabel(bv));
    return cmp?(sort.direction==='asc'?cmp:-cmp):tie(a.id,b.id);
  });
  const pages=Math.max(1,Math.ceil(filtered.length/view.pageSize));
  const page=Math.min(view.page,pages);
  return {filtered,page,pages,items:filtered.slice((page-1)*view.pageSize,page*view.pageSize)};
}

const productObservationScopes={
  'supporting-decision':{country:'US',row:/^supporting-510k:K\d{6}$/},
  denovo:{country:'US',row:/^supporting-denovo:DEN\d{6}$/},
  'supporting-di':{country:'US',row:/^supporting-di:\d{14}$/},
  canada:{country:'CA',row:/^mdall:\d{1,10}\/\d{1,10}$/},
  brazil:{country:'BR',row:/^anvisa:\d{11}$/},
  italy:{country:'IT',row:/^italy-rdm:1\/\d{7}$/},
  taiwan:{country:'TW',row:/^tfda:衛[署部]醫器輸字第\d{6}號$/u},
} as const;

function publicDetail(href:string|undefined,rowId:string,datasetId:string,cohort:AnalyticalScope['cohort']) {
  if(!href||!/^#\/[a-z]+(?:\?|$)/.test(href))return null;
  const p=inputParams(href), safe=new URLSearchParams();
  const path=href.split('?',2)[0];
  if(p.has('at-products-observation')){
    // Only trusted dataset-produced row identities can become public detail
    // locators. Search, table options and other analyst input never survive.
    const kinds=p.getAll('at-products-cohort'), observations=p.getAll('at-products-observation'), countries=p.getAll('country');
    const kind=kinds[0];
    const rule=Object.hasOwn(productObservationScopes,kind)?productObservationScopes[kind as keyof typeof productObservationScopes]:null;
    if(path!=='#/products'||cohort!=='supporting'||p.has('record')||kinds.length!==1||observations.length!==1||
       observations[0]!==rowId||datasetId!=='product-'+kind||!rule||!rule.row.test(rowId)||
       countries.length>1||(countries.length===1&&countries[0]!==rule.country))return null;
    if(countries.length)safe.set('country',rule.country);
    safe.set('at-products-cohort',kind);
    safe.set('at-products-observation',rowId);
    return path+'?'+safe.toString();
  }
  const gaps=p.getAll('at-coverage-gap');
  if(gaps.length){
    const views=p.getAll('at-view');
    if(path!=='#/evidence'||cohort!=='supporting'||datasetId!=='evidence-coverage-gaps'||p.has('record')||
      views.length!==1||views[0]!=='coverage'||gaps.length!==1||gaps[0]!==rowId||!isSourceCoverageGapId(rowId))return null;
    safe.set('at-view','coverage');
    safe.set('at-coverage-gap',rowId);
    return path+'?'+safe.toString();
  }
  for(const k of ['country','record']){const v=p.get(k);if(v&&/^[a-z0-9-]{1,120}$/i.test(v))safe.set(k,v);}
  // Local anchor is an explicit allowlisted public locator (no free-text/search state).
  const view=p.get('at-view');
  if(view&&/^(published|sources|held)$/.test(view))safe.set('at-view',view);
  const lead=p.get('at-lead');
  if(view==='held'&&lead){
    if(path!=='#/evidence'||cohort!=='candidate'||datasetId!=='evidence-held'||p.getAll('at-lead').length!==1||
       lead!==rowId||!/^[a-z0-9-]{1,100}$/.test(lead))return null;
    safe.set('at-lead',lead);
  }
  return href.split('?',2)[0]+(safe.size?'?'+safe.toString():'');
}

export function analyticalExport(id:string,scope:AnalyticalScope,ctx:AnalyticalView,
  columns:readonly AnalyticalColumn[],filtered:readonly AnalyticalRow[]) {
  const fields=columns.map(c=>c.key);
  const filterValues=Object.fromEntries(Object.entries(ctx.filters).filter(([,v])=>v).map(([k,v])=>[k,JSON.parse(v) as AnalyticalValue]));
  const filterContext={
    scope:scope.context??{}, facets:filterValues,
    tableSearchApplied:!!ctx.search, sort:ctx.sort,
  };
  const entries=filtered.map(row=>({
    row_id:row.id,detail_route:publicDetail(row.detail?.href,row.id,id,scope.cohort),
    values:Object.fromEntries(fields.map(key=>[key,cell(row,key)])),
  }));
  return {
    schema_version:'analytics-1',dataset:id,cohort:scope.cohort,grain:scope.grain,release_id:scope.releaseId,
    filters:filterContext,limits:scope.limit,row_count:entries.length,fields,rows:entries,
  };
}

export function analyticalCsv(data:ReturnType<typeof analyticalExport>) {
  const metadata=['dataset','cohort','grain','release_id','filtered_row_count','filter_context','limits','row_id','detail_route'];
  const headers=[...metadata,...data.fields];
  const prefix=[data.dataset,data.cohort,data.grain,data.release_id,String(data.row_count),JSON.stringify(data.filters),data.limits];
  return '\ufeff'+[headers,...data.rows.map(row=>[...prefix,row.row_id,row.detail_route,
    ...data.fields.map(k=>row.values[k]===null?null:String(row.values[k]))])].map(line=>line.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
