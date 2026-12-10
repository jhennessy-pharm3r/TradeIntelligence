import type {LabEvidence} from './quantra-laboratory-evidence.ts';

export const beneluxQuantraStudies:readonly LabEvidence[]=[
 {id:'nl-maastricht-qplus-pmid-39256077',country:'NL',kind:'published-study',
  title:'Maastricht · University Medical Center QPlus study',
  observation:'Willers and colleagues report a prospective QPlus and ROTEM comparison at Maastricht University Medical Center. The abstract reports 100 samples analyzed by both methods; the QPlus comparison ran alongside standard ROTEM monitoring.',
  boundary:'This documents research at the named site. The 100 are samples in the analysis, not device units or cartridge purchases. The study does not establish routine QPlus care, current use, a supplier, delivery or import.',
  dates:[{label:'Paper first published online',value:'2024-08-07'}],
  sources:[{label:'Willers et al. · PubMed 39256077, setting, methods and affiliations',url:'https://pubmed.ncbi.nlm.nih.gov/39256077/'}],
  terms:['maastricht','maastricht university medical center','maastricht umc+','39256077','10.1053/j.jvca.2024.07.046','qplus','quantra qplus']},
 {id:'be-jolimont-qplus-pmid-41452040',country:'BE',kind:'published-study',
  title:'Haine-Saint-Paul · Jolimont Hospital QPlus study',
  observation:'Frédéric and colleagues report a single-site QPlus comparison at Jolimont Hospital from January to June 2024. The final abstract puts the QPlus testing in the laboratory and the TEG-5000 testing in the operating room.',
  boundary:'This is historical research. The hospital directory identifies the Jolimont site, not a supplier, installation or current use. The study is not a laboratory accreditation for Quantra.',
  dates:[{label:'Research period starts, as reported in the final abstract',value:'2024-01'},
   {label:'Research period ends, as reported in the final abstract',value:'2024-06'},
   {label:'Paper first published online',value:'2025-12-26'}],
  sources:[{label:'Frédéric et al. · PubMed 41452040, final abstract and affiliations',url:'https://pubmed.ncbi.nlm.nih.gov/41452040/'},
   {label:'CHU HELORA · Jolimont hospital site directory',url:'https://www.helora.be/hopitaux/nos-centres-de-prelevements/hopital-de-la-louviere-site-jolimont'}],
  terms:['jolimont','jolimont hospital','haine-saint-paul','41452040','10.1177/02676591251412308','qplus','quantra qplus']},
];
