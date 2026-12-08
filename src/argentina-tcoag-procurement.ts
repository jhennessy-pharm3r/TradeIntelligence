import type {Route} from './model.ts';
import observations from './organization-procurement/buenos-aires-tcoag.json' with {type:'json'};

const tidy=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const serial=(s:string)=>s.toUpperCase().replace(/[^A-Z0-9]/g,'');
const has=(words:string[],q:string)=>words.map(tidy).includes(q);
export function selectArgentinaTcoagProcurement(route:Route){
  if(!['products','organization'].includes(route.page)||route.record||!!route.jurisdiction&&route.jurisdiction!=='AR')return;
  const {illia,argerich}=observations;
  const q=tidy(route.q);
  const both=(!q&&route.jurisdiction==='AR')||has([illia.model,'Destiny Plus',illia.supplier],q);
  const wholeIllia=both||has([illia.buyer,'Hospital Illia','Illia'],q)||serial(route.q)===illia.normalizedDeviceKey;
  const proceedings=illia.proceedings.filter(r=>wholeIllia||has([r.actId,r.tenderId,r.relatedAward?.act??r.actId],q));
  const showArgerich=both||has([argerich.buyer,'Hospital Argerich','Argerich',argerich.actId,argerich.tenderId,'DT100','DT 100'],q)||
    serial(route.q)===argerich.loan.dt100SerialAsFiled;
  if(!proceedings.length&&!showArgerich)return;
  return {illia:proceedings.length?{...illia,proceedings}:null,argerich:showArgerich?argerich:null};
}
