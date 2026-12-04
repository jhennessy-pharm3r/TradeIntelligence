export const tariffPageSize=25;
export const tariffSearchLimit=160;
const codePattern=/^\d{4}\.\d{2}\.\d{4}$/;
type Chapter=''|'29'|'30';
export type TariffScope={q:string;chapter:Chapter;page:number|null;code:string|null};
type ReadScope=TariffScope&{invalidScope:boolean;invalidCode:boolean};
export function normalizeTariffSearch(raw:string):string|null{
  const q=raw.trim();
  return q.length<=tariffSearchLimit&&!/[\u0000-\u001f\u007f]/.test(q)?q:null;
}

export function parseTariffCatalogue(hash:string):ReadScope{
  const params=new URLSearchParams(hash.startsWith('#/tariffs?')?hash.slice('#/tariffs?'.length):'');
  const unique=(key:string)=>{const values=params.getAll(key);return values.length===1?values[0]:null;};
  const q=normalizeTariffSearch(unique('q')??''),chapter=unique('chapter')??'',page=unique('page'),code=unique('code');
  const validChapter=chapter===''||chapter==='29'||chapter==='30';
  const n=page===null?null:Number(page);
  const validPage=page===null||n!==null&&/^[1-9]\d*$/.test(page)&&Number.isSafeInteger(n);
  return {q:q??'',chapter:validChapter?chapter:'',page:validPage?n:null,code:code&&codePattern.test(code)?code:null,
    invalidScope:!validChapter||!validPage||q===null||['q','chapter','page'].some(key=>params.getAll(key).length>1),
    invalidCode:params.has('code')&&!(code&&codePattern.test(code))};
}

export function tariffCatalogueHref({q,chapter,page,code}:TariffScope):string{
  const params=new URLSearchParams();
  const search=normalizeTariffSearch(q);
  if(search)params.set('q',search);
  if(chapter)params.set('chapter',chapter);
  if(page!==null&&page>1&&Number.isSafeInteger(page))params.set('page',String(page));
  if(code&&codePattern.test(code))params.set('code',code);
  return '#/tariffs'+(params.size?'?'+params:'');
}

type TariffRow={code:string;description:string;chapter:string};
type Entry<R>={row:R;sourceIndex:number;selectable:boolean};
type Detail<R>={kind:'none'|'invalid'|'missing'|'duplicate'|'outside'}|{kind:'exact';row:R};

export function selectTariffCatalogue<R extends TariffRow>(rows:readonly R[],scope:ReadScope){
  if(scope.invalidScope){
    // A malformed saved scope is not an unfiltered request. Neither a detail
    // nor any catalogue rows are eligible until the user chooses a valid scope.
    const detail:Detail<R>={kind:scope.code||scope.invalidCode?'invalid':'none'};
    const hidden:Entry<R>[]=[];
    return {detail,page:1,pages:1,filtered:hidden,shown:hidden};
  }
  const counts=new Map<string,number>();
  for(const row of rows)counts.set(row.code,(counts.get(row.code)??0)+1);
  const q=scope.q.toLowerCase();
  const filtered:Entry<R>[]=[];
  rows.forEach((row,sourceIndex)=>{
    if((!scope.chapter||row.chapter===scope.chapter)&&(!q||[row.code,row.code.replaceAll('.',''),row.description].some(value=>value.toLowerCase().includes(q))))
      filtered.push({row,sourceIndex,selectable:codePattern.test(row.code)&&counts.get(row.code)===1});
  });
  const detailIndex=scope.code?filtered.findIndex(({row})=>row.code===scope.code):-1;
  const pages=Math.max(1,Math.ceil(filtered.length/tariffPageSize));
  const detailPage=detailIndex<0?null:Math.floor(detailIndex/tariffPageSize)+1;
  const page=Math.min(scope.page??(scope.code&&counts.get(scope.code)===1?detailPage:null)??1,pages);
  const matches=scope.code?counts.get(scope.code)??0:0;
  let detail:Detail<R>={kind:'none'};
  if(scope.invalidCode)detail={kind:'invalid'};
  else if(scope.code){
    if(!matches)detail={kind:'missing'};
    else if(matches!==1)detail={kind:'duplicate'};
    else if(detailPage!==page||(scope.page!==null&&scope.page!==page))detail={kind:'outside'};
    else detail={kind:'exact',row:filtered[detailIndex].row};
  }
  return {detail,page,pages,filtered,shown:filtered.slice((page-1)*tariffPageSize,page*tariffPageSize)};
}
