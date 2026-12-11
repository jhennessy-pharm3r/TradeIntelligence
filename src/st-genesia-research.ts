import type {Route} from './model.ts';
import consortium from '../lanes/d-i-st-genesia-iberia-study-20261211/receipt.json' with {type:'json'};
import witnesses from '../lanes/d-i-st-genesia-research-witnesses-20261211/receipt.json' with {type:'json'};

export const stGenesiaResearch={
 iberia:consortium.iberianArticle,
 france:consortium.separateFrenchRegistry,
 uk:witnesses.ukResearchSummary,
 publication:witnesses.publishedResearch,
 swissPlanning:witnesses.swissPlannedResearch,
} as const;

const productTerms=new Set(['st genesia','st-genesia']);
const iberiaTerms=new Set([stGenesiaResearch.iberia.doi,stGenesiaResearch.iberia.pmcid.toLowerCase()]);
const ukTerms=new Set([stGenesiaResearch.uk.key,'iras '+stGenesiaResearch.uk.key,stGenesiaResearch.uk.ethicsReference.toLowerCase()]);
const franceTerms=new Set([stGenesiaResearch.france.nctId.toLowerCase()]);
const swissTerms=new Set([stGenesiaResearch.publication.doi,stGenesiaResearch.publication.pmid]);

export function selectStGenesiaResearch(route:Route){
 if(route.page!=='products'||route.record)return null;
 const q=route.q.toLowerCase().replace(/®/g,'').trim().replace(/\s+/g,' ');
 const general=productTerms.has(q),country=route.jurisdiction;
 const iberia=(general||iberiaTerms.has(q))&&['','ES','PT'].includes(country);
 const france=(general||franceTerms.has(q))&&['','FR'].includes(country);
 const uk=(general||ukTerms.has(q))&&['','GB'].includes(country);
 const publication=(general||swissTerms.has(q))&&!country;
 const swissPlanning=general&&['','CH'].includes(country);
 if(!(iberia||france||uk||publication||swissPlanning))return null;
 return {iberia,france,uk,publication,swissPlanning,country,
  centers:iberia?stGenesiaResearch.iberia.centers.filter(r=>!country||country===r.country):[]};
}
