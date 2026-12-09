import type {Route} from './model.ts';
import receipt from './qplus-pediatric-studies.runtime.json' with {type:'json'};
export const qplusPediatricResearch=receipt;
const normalize=(s:string)=>s.trim().toLowerCase().replace(/\s+/g,' ');
const topics=new Set(['qplus pediatrics','quantra qplus pediatrics','qplus pediatric research','quantra qplus pediatric research']);
const countryCode=(name:string)=>name==='United States'?'US':name==='Switzerland'?'CH':'';
export function selectQPlusPediatricResearch(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='US'&&route.jurisdiction!=='CH'))return [];
 const q=normalize(route.q);
 return qplusPediatricResearch.studies.filter(x=>topics.has(q)||q===normalize(x.id)||q===normalize(x.protocol))
  .map(study=>({...study,sites:study.sites.filter(x=>!route.jurisdiction||countryCode(x.country)===route.jurisdiction)})).filter(x=>x.sites.length);
}

export function selectEarlierQPlusPediatricResearch(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const q=normalize(route.q), t=qplusPediatricResearch.earlierTerminated;
 return topics.has(q)||q===normalize(t.id)||q===normalize(t.protocol)?t:null;
}

export function selectStanfordQPlusPilot(route:Route){
 if(route.record||(route.page!=='products'&&route.page!=='regulation')||(route.jurisdiction&&route.jurisdiction!=='US'))return null;
 const q=normalize(route.q), stanford=qplusPediatricResearch.completedStanford;
 return topics.has(q)||q===normalize(stanford.id)||q===normalize(stanford.protocol)||q==='stanford qplus pilot'?stanford:null;
}
