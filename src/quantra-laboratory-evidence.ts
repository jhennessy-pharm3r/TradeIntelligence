import {limogesQuantraEvidence} from './fr-cofrac-related-methods.ts';
import {reunionQuantraEvidence} from './reunion-quantra-evidence.ts';
import {beneluxQuantraStudies} from './benelux-quantra-studies.ts';
import type {Route} from './model.ts';
import fdaDeNovo from '../lanes/d-i-fda-den180017-reader/runtime.json' with {type:'json'};

type EvidenceDate = {label:string; value:string};
type Source = {label:string; url:string};
export type LabEvidence = {
 id:string; country:'FR'|'EE'|'GB'|'CH'|'US'|'JP'|'NL'|'BE'; title:string; kind:'scope'|'reported-use'|'reported-program'|'withdrawn-study'|'published-study';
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
 {id:'ch-nct04210830',country:'CH',title:'Zürich · Klinik Im Park QPlus study',kind:'published-study',
  observation:'The authors report that HemoSonics LLC supplied Quantra equipment and QPlus cartridges at no charge for this study and partly funded a study nurse. The paper and trial registry name one study site: Klinik Im Park, Zürich.',
  boundary:'The paper reports 38 participants enrolled, one withdrawal and 72 pairs of measurements. The registry reports 35 participants and different study dates. These are separate source figures, not cartridge quantities. No purchase, installed base, shipment origin or current use is verified.',
  dates:[{label:'Study start recorded in the registry',value:'2018-11-01'},{label:'Paper’s collection period started',value:'2018-12-15'},{label:'Primary completion recorded in the registry',value:'2019-10-03'},{label:'Paper’s collection period ended',value:'2019-10-30'},{label:'Trial registry first posted',value:'2019-12-26'},{label:'Study paper published',value:'2021-10-28'}],
  sources:[
   {label:'Baulig et al., BMC Anesthesiology · methods, page 2 (CC BY 4.0)',url:'https://link.springer.com/content/pdf/10.1186/s12871-021-01469-5.pdf#page=2'},
   {label:'Baulig et al. · funding disclosure, page 11 (CC BY 4.0)',url:'https://link.springer.com/content/pdf/10.1186/s12871-021-01469-5.pdf#page=11'},
   {label:'ClinicalTrials.gov · NCT04210830',url:'https://clinicaltrials.gov/study/NCT04210830'},
  ],terms:['zurich','klinik im park','nct04210830','2018-01799','10.1186/s12871-021-01469-5','qplus','quantra qplus']},
 {id:'us-nct03152461',country:'US',title:'United States · four-site QPlus FDA study',kind:'published-study',
  observation:'The FDA decision summary identifies one QPlus study at the University of Virginia, Duke University Medical Center, the Medical University of South Carolina and the University of Maryland. The trial registry gives the corresponding four locations and names HemoSonics LLC as lead sponsor.',
  boundary:'The FDA reports 302 consented, 25 who did not complete and 277 eligible. The registry records 302 enrolled; the article describes its 277-subject cohort. These are not separate studies or equipment counts. The sources do not verify purchases, equipment placement today, or shipments.',
  dates:[{label:'Actual study start in the registry',value:'2017-05-23'},{label:'Actual primary completion in the registry',value:'2018-02-09'}],
  sources:[
   {label:'FDA DEN180017 decision record · study located in review, page 17',url:fdaDeNovo.source.url},
   {label:'ClinicalTrials.gov · NCT03152461',url:'https://clinicaltrials.gov/study/NCT03152461'},
   {label:'Anesthesia & Analgesia · published cohort',url:'https://doi.org/10.1213/ANE.0000000000004659'},
  ],terms:['nct03152461','den180017','10.1213/ane.0000000000004659','qplus','quantra qplus','duke university medical center','university of virginia','medical university of south carolina','university of maryland']},

 {id:'us-nct05501730',country:'US',title:'Prescott · Yavapai Regional Medical Center QPlus',kind:'published-study',
  observation:'The authors report that Yavapai Regional Medical Center introduced Quantra QPlus to guide transfusion decisions in cardiac surgery in October 2019. The registry names the same hospital. HemoSonics sponsored the study and the paper discloses funding for research ethics review fees and data extraction.',
  boundary:'The retrospective paper analyzed 64 cases before and 64 after. The registry reports 128 enrolled and separate 2021 study dates; the paper covers historical clinical data from January 2019 to April 2021. This is evidence of reported use then, not a purchase, installation date, present inventory or a transferable outcome.',
  dates:[{label:'Clinical use introduced as reported by the authors',value:'2019-10'},{label:'Registry study start',value:'2021-06-15'},{label:'Registry study completion',value:'2021-12-15'},{label:'Paper published',value:'2023-04-17'}],
  sources:[
   {label:'Tibi et al. · published study and funding disclosure (CC BY 4.0)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10109219/'},
   {label:'ClinicalTrials.gov · NCT05501730',url:'https://clinicaltrials.gov/study/NCT05501730'},
  ],terms:['yavapai','yavapai regional medical center','prescott','nct05501730','hemcs-038','10.1186/s13019-023-02245-x','qplus','quantra qplus']},

 limogesQuantraEvidence,
 ...reunionQuantraEvidence,
 {id:'jp-dokkyo-qplus-pmid-39755469',country:'JP',title:'Koshigaya · Dokkyo Saitama Medical Center QPlus study',kind:'published-study',
  observation:'Suzuki and colleagues report a single-centre Quantra QPlus study with 50 participants enrolled. Their affiliations identify Dokkyo Medical University Saitama Medical Center. Separately, hospital ethics minutes list a QPlus study end report under reference 21054.',
  boundary:'This is historical research evidence, not proof of a purchase, installation, present use or use of the cartridges in the 2021 recall.',
  dates:[{label:'Study end report listed in committee minutes',value:'2023-09-13'},{label:'Paper first published online',value:'2024-12-09'}],
  sources:[{label:'Suzuki et al. · PubMed 39755469, abstract and affiliations',url:'https://pubmed.ncbi.nlm.nih.gov/39755469/'},
   {label:'Dokkyo · ethics committee minutes, page 12',url:'https://dept.dokkyomed.ac.jp/dep-k/shien/research/files/committee/202309record.pdf#page=12'},
   {label:'Dokkyo · Saitama Medical Center campus directory',url:'https://www.dokkyomed.ac.jp/dmu/english/patients/saitama.html'}],
  terms:['dokkyo','dokkyo saitama','dokkyo medical university saitama medical center','koshigaya','39755469','21054','qplus','quantra qplus','10.1053/j.jvca.2024.12.009']},
 ...beneluxQuantraStudies,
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
