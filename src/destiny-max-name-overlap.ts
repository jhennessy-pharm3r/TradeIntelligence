import type {Route} from './model.ts';
import data from './destiny-max-name-overlap.runtime.json' with {type:'json'};
const clean=(v:string)=>v.trim().replace(/\s+/g,' ').toLowerCase();
export const destinyNameOverlap=data;
export const destinyFdaReview='https://www.accessdata.fda.gov/cdrh_docs/reviews/K083896.pdf';
export function selectDestinyNames(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='BR'&&route.jurisdiction!=='US'))return;
 const q=clean(route.q);
 const any=['k083896','destiny max','destiny max coagulation analyzer'];
 if(any.includes(q))return data.rows;
 const matched=data.rows.filter(x=>x.brId===q||clean(x.brName)===q);
 return matched.length?matched:undefined;
}
