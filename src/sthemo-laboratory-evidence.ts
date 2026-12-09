import {frAdditionalSthemoEvidence} from './fr-cofrac-related-methods.ts';
import type {Route} from './model.ts';
import type {LabEvidence} from './quantra-laboratory-evidence.ts';
import evidence from '../lanes/d-j-i-fr-cofrac-sthemo-method-scopes/original-receipt-narrow.json' with {type:'json'};

const normalize=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().toLowerCase().replace(/\s+/g,' ');
const analysts:Readonly<Record<string,{observation:string;boundary:string;terms:string[]}>>={
 '8-3318':{
  observation:'The Paris laboratory reports putting the named methods into production after changing from Werfen to Stago. It names both analyzer models and lists DDi M REF 01234 for D-dimer and PT M REF 01218 for prothrombin time.',
  boundary:'The two references identify reagents, not analyzers. Neither identifies a recalled lot. The production date applies to the listed methods, not an installation or purchase date.',
  terms:['paris','robert debre','aphp robert debre','01234','ref 01234','01218','ref 01218','sthemo ddi m','ddi m','sthemo pt m','pt m'],
 },
 '8-3367':{
  observation:'The Nîmes laboratory lists sthemO 201 and 301 and notes a March 2025 equipment change on selected methods. Some methods show just one model or another instrument. The D-dimer row lists VIDAS 3.',
  boundary:'March 2025 is a month, not a commissioning day. This scope does not supply the Paris reagent references or link either analyzer to a specific unit or lot.',
  terms:['nimes','chu de nimes','chu nimes'],
 },
};
const modelQueries=new Set(['sthemo','sthemo 201','sthemo 301']);

export function selectSthemoLabEvidence(route:Route):readonly LabEvidence[]{
 if(route.page!=='products'||route.record||(route.jurisdiction&&route.jurisdiction!=='FR'))return [];
 const q=normalize(route.q);
 if(!q)return [];
 const exactModels=evidence.labs.filter(l=>modelQueries.has(q)||q===l.dossier||analysts[l.dossier].terms.includes(q)).map(l=>({
  id:'fr-cofrac-'+l.dossier,country:'FR' as const,kind:'scope' as const,
  title:l.city+' · '+l.site,
  observation:analysts[l.dossier].observation,boundary:analysts[l.dossier].boundary,
  dates:[{label:'Scope version '+l.version+' published',value:l.published},{label:l.event,value:l.observed}],
  sources:l.locators,
  terms:[l.dossier,...analysts[l.dossier].terms],
 }));
 return [...exactModels,...frAdditionalSthemoEvidence.filter(row=>q==='sthemo'||row.terms.includes(q))];
}
