import type {LabEvidence} from './quantra-laboratory-evidence.ts';

const place=['reunion','la reunion','chu de la reunion','felix guyon','saint-denis','saint denis'];

export const reunionQuantraEvidence:readonly LabEvidence[]=[
 {id:'fr-reunion-quantra-program-89030',country:'FR',kind:'reported-program',
  title:'Réunion · CHU point-of-care program',
  observation:'The hospital lists four Quantra analyzers across its point-of-care program in recruitment notice 89030.',
  boundary:'The count is for the program as a whole. The notice lists program locations separately and does not allocate analyzers to any campus, date the count or establish purchase, installation, accreditation or current inventory.',
  dates:[{label:'Advertised position start (not the inventory date)',value:'2026-09-01'}],
  sources:[{label:'CHU de La Réunion · notice 89030, point-of-care analyzer fleet',url:'https://chu-reunion-nord.mstaff.co/offer/89030'}],
  terms:[...place,'89030']},
 {id:'fr-reunion-qplus-pmid-42613202',country:'FR',kind:'published-study',
  title:'Saint-Denis, Réunion · Félix Guyon QPlus study',
  observation:'Caron and colleagues report a single-centre Quantra QPlus study with 100 participants. The publication identifies Félix Guyon University Hospital in Saint-Denis.',
  boundary:'This is historical research, not an additional analyzer count or a purchase. The study does not locate any of the four analyzers listed separately in the hospital notice.',
  dates:[{label:'Paper first published online',value:'2026-08-19'}],
  sources:[{label:'Caron et al. · PubMed 42613202, methods, results and affiliations',url:'https://pubmed.ncbi.nlm.nih.gov/42613202/'},
   {label:'British Journal of Anaesthesia · published article',url:'https://doi.org/10.1016/j.bja.2026.06.021'}],
  terms:[...place,'qplus','quantra qplus','plaqua','42613202','10.1016/j.bja.2026.06.021']},
];
