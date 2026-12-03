export const periods=['2026-08','2026-09','2026-10'] as const;
export type Period=typeof periods[number];
export type MarketRow=[fei:string,code:string,origin:string,action:string,week:string,count:number];
export type Fact=[period:Period,...MarketRow];
export type Month={period:Period;sourceRows:number;selectedRows:number;groups:number;companies:Record<string,string>;rows:MarketRow[]};
export type MarketIndex={schemaVersion:1;tier:'reviewed-upstream';upstream:string;source:string;scope:string;rights:string;policy:string;portal:string;labels:Record<string,string>;periods:{period:Period;file:string;sourceUrl:string;sourceRows:number;selectedRows:number;groups:number;sha256:string;input:{path:string;url:string;sha256:string};weeklySources:{week:number;archiveMember:string;selectedRows:number;uncompressedSha256:string}[]}[];totals:{sourceRows:number;selectedRows:number;groups:number;feis:number;codes:number;origins:number}};
export type MarketFilter={period:''|Period;origin:string;fei:string;code:string;action:string;category:string;view:'overview'|'companies'|'products'|'records'|'atlas'|'sources'|'registry'};
export const categories=['Pharmaceutical necessities','Antibiotics','Biologics','Drug products'];
export function category(code:string){
  switch(code.slice(0,2)){case '55':return categories[0];case '56':return categories[1];case '57':return categories[2];default:return categories[3];}
}
export function parseMarket(hash:string):MarketFilter|null{
  const [path,query]=hash.split('?',2);if(path!=='#/market')return null;
  const p=new URLSearchParams(query),get=(key:string,pattern:RegExp)=>{const s=p.get(key)??'';return pattern.test(s)?s:'';};
  const period=p.get('period')??'',view=p.get('view')??'overview',cat=p.get('category')??'';
  return {period:periods.includes(period as Period)?period as Period:'',origin:get('origin',/^[A-Z]{2}$/),fei:get('fei',/^\d{1,15}$/),code:get('code',/^[A-Z0-9]{3,20}$/),action:get('action',/^[A-Za-z /-]{1,79}$/),category:categories.includes(cat)?cat:'',view:['overview','companies','products','records','atlas','sources','registry'].includes(view)?view as MarketFilter['view']:'overview'};
}
export function marketHref(f:MarketFilter){const p=new URLSearchParams();for(const [k,v] of Object.entries(f))if(v&&(k!=='view'||v!=='overview'))p.set(k,v);return '#/market'+(p.size?'?'+p:'');}
export function facts(months:Month[]):Fact[]{return months.flatMap(m=>m.rows.map(r=>[m.period,...r] as Fact));}
/** Only pass loadedPeriod for rows from one period-checked shard. May return rows directly; treat the result as read-only. */
export function select(rows:Fact[],f:MarketFilter,loadedPeriod?:Period){
  const period=f.period===loadedPeriod?'':f.period;
  if(!period&&!f.fei&&!f.code&&!f.origin&&!f.action&&!f.category)return rows;
  return rows.filter(([p,fei,code,origin,action])=>(!period||p===period)&&(!f.fei||fei===f.fei)&&(!f.code||code===f.code)&&(!f.origin||origin===f.origin)&&(!f.action||action===f.action)&&(!f.category||category(code)===f.category));
}
export type Rank=[key:string,count:number];
export function summarize(rows:Fact[]){
  const maps={origin:new Map<string,number>(),company:new Map<string,number>(),product:new Map<string,number>(),action:new Map<string,number>(),category:new Map<string,number>(),week:new Map<string,number>()};
  const add=(map:Map<string,number>,key:string,n:number)=>map.set(key,(map.get(key)??0)+n);
  let total=0,refusal=0;
  for(const [p,fei,code,origin,action,week,n] of rows){
    total+=n;if(action==='FDA refusal'||action==='FDA detention / hold')refusal+=n;
    add(maps.origin,origin,n);add(maps.company,fei,n);add(maps.product,code,n);
    add(maps.action,action,n);add(maps.category,category(code),n);add(maps.week,p+' '+week,n);
  }
  // Counters and origin geometry share these maps. Most routes do not render
  // every ranking; defer order work until a chart or directory needs it.
  const ordered:Partial<Record<keyof typeof maps,Rank[]>>={};
  const rank=(key:keyof typeof maps):Rank[]=>ordered[key]??=Array.from(maps[key]).sort(
    key==='week'?(a,b)=>a[0].localeCompare(b[0]):(a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const ranks={
    get origin(){return rank('origin');},get company(){return rank('company');},
    get product(){return rank('product');},get action(){return rank('action');},
    get category(){return rank('category');},get week(){return rank('week');},
  };
  return {total,refusal,origins:maps.origin.size,feis:maps.company.size,codes:maps.product.size,maps,ranks};
}
export function csv(rows:Fact[],pin:string){
  const cell=(x:string|number)=>'"'+String(x).replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';
  return ['source_archive,manufacturer_fei,fda_product_code,reported_origin,fda_disposition,source_week,fda_line_count,evidence_tier,upstream_commit',...rows.map(r=>[...r,'reviewed-upstream',pin].map(cell).join(','))].join('\r\n')+'\r\n';
}
