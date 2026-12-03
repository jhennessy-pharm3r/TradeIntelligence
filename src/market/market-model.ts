export const periods=['2026-08','2026-09','2026-10'] as const;
export type Period=typeof periods[number];
export type MarketRow=[fei:string,code:string,origin:string,action:string,week:string,count:number];
export type Fact=[period:Period,...MarketRow];
export type Month={period:Period;sourceRows:number;selectedRows:number;groups:number;companies:Record<string,string>;rows:MarketRow[]};
export type MarketIndex={schemaVersion:1;tier:'reviewed-upstream';upstream:string;source:string;scope:string;rights:string;policy:string;portal:string;labels:Record<string,string>;periods:{period:Period;file:string;sourceUrl:string;sourceRows:number;selectedRows:number;groups:number;sha256:string;input:{path:string;url:string;sha256:string};weeklySources:{week:number;archiveMember:string;selectedRows:number;uncompressedSha256:string}[]}[];totals:{sourceRows:number;selectedRows:number;groups:number;feis:number;codes:number;origins:number}};
export type MarketFilter={period:''|Period;origin:string;fei:string;code:string;action:string;category:string;view:'overview'|'companies'|'products'|'records'|'atlas'|'sources'|'registry'};
export const categories=['Pharmaceutical necessities','Antibiotics','Biologics','Drug products'];
export function category(code:string){return ({'55':categories[0],'56':categories[1],'57':categories[2]} as Record<string,string>)[code.slice(0,2)]??categories[3];}
export function parseMarket(hash:string):MarketFilter|null{
  const [path,query]=hash.split('?',2);if(path!=='#/market')return null;
  const p=new URLSearchParams(query),get=(key:string,pattern:RegExp)=>{const s=p.get(key)??'';return pattern.test(s)?s:'';};
  const period=p.get('period')??'',view=p.get('view')??'overview',cat=p.get('category')??'';
  return {period:periods.includes(period as Period)?period as Period:'',origin:get('origin',/^[A-Z]{2}$/),fei:get('fei',/^\d{1,15}$/),code:get('code',/^[A-Z0-9]{3,20}$/),action:get('action',/^[A-Za-z /-]{1,79}$/),category:categories.includes(cat)?cat:'',view:['overview','companies','products','records','atlas','sources','registry'].includes(view)?view as MarketFilter['view']:'overview'};
}
export function marketHref(f:MarketFilter){const p=new URLSearchParams();for(const [k,v] of Object.entries(f))if(v&&(k!=='view'||v!=='overview'))p.set(k,v);return '#/market'+(p.size?'?'+p:'');}
export function facts(months:Month[]):Fact[]{return months.flatMap(m=>m.rows.map(r=>[m.period,...r] as Fact));}
export function select(rows:Fact[],f:MarketFilter){return rows.filter(([p,fei,code,origin,action])=>(!f.period||p===f.period)&&(!f.fei||fei===f.fei)&&(!f.code||code===f.code)&&(!f.origin||origin===f.origin)&&(!f.action||action===f.action)&&(!f.category||category(code)===f.category));}
export type Rank=[key:string,count:number];
export function summarize(rows:Fact[]){
  const maps={origin:new Map<string,number>(),company:new Map<string,number>(),product:new Map<string,number>(),action:new Map<string,number>(),category:new Map<string,number>(),week:new Map<string,number>()};
  let total=0,refusal=0;
  for(const [p,fei,code,origin,action,week,n] of rows){
    total+=n;if(action==='FDA refusal'||action==='FDA detention / hold')refusal+=n;
    const keys={origin,company:fei,product:code,action,category:category(code),week:p+' '+week};
    for(const k of Object.keys(keys) as (keyof typeof keys)[]){const m=maps[k],v=keys[k];m.set(v,(m.get(v)??0)+n);}
  }
  const rank=(m:Map<string,number>):Rank[]=>[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  return {total,refusal,origins:maps.origin.size,feis:maps.company.size,codes:maps.product.size,maps,ranks:{origin:rank(maps.origin),company:rank(maps.company),product:rank(maps.product),action:rank(maps.action),category:rank(maps.category),week:[...maps.week].sort((a,b)=>a[0].localeCompare(b[0]))}};
}
export function csv(rows:Fact[],pin:string){
  const cell=(x:string|number)=>'"'+String(x).replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')+'"';
  return ['source_archive,manufacturer_fei,fda_product_code,reported_origin,fda_disposition,source_week,fda_line_count,evidence_tier,upstream_commit',...rows.map(r=>[...r,'reviewed-upstream',pin].map(cell).join(','))].join('\r\n')+'\r\n';
}
