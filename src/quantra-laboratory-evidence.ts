import type {Route} from './model.ts';

type EvidenceDate = {label:string; value:string};
type Source = {label:string; url:string};
type LabEvidence = {
 id:string; country:'FR'|'EE'|'GB'; title:string; kind:'scope'|'reported-use'|'withdrawn-study';
 observation:string; boundary:string; dates:EvidenceDate[]; sources:Source[]; terms:string[];
};

const cofrac='https://tools.cofrac.fr/annexes/pdet0/';
const french=(id:string,site:number,code:number):Source[]=>[
 {label:'Cofrac '+id+' · site-sorted scope, page '+site,url:cofrac+id+'_pds.pdf#page='+site},
 {label:'Cofrac '+id+' · code-sorted scope, page '+code,url:cofrac+id+'_pdc.pdf#page='+code},
];

export const quantraLabEvidence:ReadonlyArray<LabEvidence>=[
 {id:'fr-cofrac-8-3340',country:'FR',title:'Brest · Hôpital de la Cavale Blanche',kind:'scope',
  observation:'The laboratory lists Quantra in its whole-blood coagulation scope for the Bloc CCTV, under method LAB-EBMD-ANA-MOP-012.',
  boundary:'The two layouts document the same published method at one site. The extension date is not an installation date.',
  dates:[{label:'Scope version 10 published',value:'2026-12-03'},{label:'Extension noted in the method row',value:'2024-07-10'}],
  sources:french('8-3340',18,22),terms:['brest','8-3340','lab-ebmd-ana-mop-012']},
 {id:'fr-cofrac-8-3459',country:'FR',title:'Orléans · CHU laboratory',kind:'scope',
  observation:'The laboratory lists Quantra in its coagulation scope for the obstetrics operating block and delivery room, under method LAB-MO-702.',
  boundary:'This row is for the Orléans laboratory, not the Pithiviers unit. The two layouts are not separate records.',
  dates:[{label:'Scope version 49 published',value:'2026-12-08'},{label:'Extension noted in the method row',value:'2021-11'}],
  sources:french('8-3459',31,35),terms:['orleans','8-3459','lab-mo-702']},
 {id:'fr-cofrac-8-4000',country:'FR',title:'Villejuif · Gustave Roussy laboratory',kind:'scope',
  observation:'The laboratory lists Quantra in its whole-blood coagulation scope under method D-EQT-MO015.',
  boundary:'The row does not give an extension date. The two layouts are not separate records.',
  dates:[{label:'Scope version 21 published',value:'2026-11-26'}],
  sources:french('8-4000',19,20),terms:['villejuif','gustave roussy','8-4000','d-eqt-mo015']},
 {id:'ee-eak-m008',country:'EE',title:'Tallinn · Mustamäe laboratory',kind:'reported-use',
  observation:'The hospital handbook reports Quantra use with QPlus and QStat. It cites the kit instructions for KT-0010 and KT-0022. The Estonian Accreditation Centre lists the matching method at Mustamäe under J-LAB/HE-6.1.3.12.',
  boundary:'The accreditation annex does not name the analyzer or cartridges. The handbook references do not establish inventory, lots or first use.',
  dates:[{label:'Handbook modification date shown',value:'2026-08-31'},{label:'Separate handbook last-updated field',value:'2024-11-17'},{label:'M008 annex effective',value:'2026-12-03'}],
  sources:[
   {label:'Hospital handbook · device and cartridge families, page 1',url:'https://www.regionaalhaigla.ee/node/911/chapter/11056/pdf#page=1'},
   {label:'Hospital handbook · kit instruction references, page 4',url:'https://www.regionaalhaigla.ee/node/911/chapter/11056/pdf#page=4'},
   {label:'EAK M008 · Mustamäe method, page 4',url:'https://eak.ee/dokumendid/pdf/kasitlusala/M008.pdf#page=4'},
   {label:'EAK M008 · Tallinn address, page 12',url:'https://eak.ee/dokumendid/pdf/kasitlusala/M008.pdf#page=12'},
  ],terms:['tallinn','mustamae','m008','j-lab/he-6.1.3.12','qplus','qstat','kt-0010','kt-0022','quantra qplus','quantra qstat']},
 {id:'gb-nct04274699',country:'GB',title:'Cambridge · proposed Quantra study',kind:'withdrawn-study',
  observation:'The UK Health Research Authority records a favorable ethics opinion for the proposed evaluation. ClinicalTrials.gov names Cambridge University Hospitals NHS Foundation Trust as sponsor and HemoSonics LLC as collaborator; the study was withdrawn with zero participants.',
  boundary:'This is a planned study, not an operating site or evidence of device use. The withdrawal explanation does not name who withdrew funding.',
  dates:[{label:'Ethics opinion issued',value:'2020-06-14'},{label:'Latest registry update posted',value:'2023-07-20'}],
  sources:[
   {label:'Health Research Authority · IRAS 256865 / REC 20/LO/0695',url:'https://www.hra.nhs.uk/planning-and-improving-research/application-summaries/research-summaries/point-of-care-coagulation-monitoring-in-liver-transplantation/'},
   {label:'ClinicalTrials.gov · NCT04274699',url:'https://clinicaltrials.gov/study/NCT04274699'},
  ],terms:['cambridge','nct04274699','256865','20/lo/0695']},
];

const normalize=(text:string)=>text.normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().toLowerCase();
export function selectQuantraLabEvidence(route:Route) {
 if(route.page!=='products'||route.record)return [];
 const q=normalize(route.q);
 if(!q)return [];
 const wholeFamily=q==='quantra'||q==='quantra hemostasis system';
 return quantraLabEvidence.filter(row=>
  (!route.jurisdiction||route.jurisdiction===row.country)&&(wholeFamily||row.terms.includes(q)));
}
