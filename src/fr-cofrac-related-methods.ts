import type {LabEvidence} from './quantra-laboratory-evidence';
const sourceRoot='https://tools.cofrac.fr/annexes/pdet0/';
const cofrac=(file:string,page:number,label:string)=>({label,url:sourceRoot+file+'.pdf#page='+page});

const limoges={
 dossier:'8-2607',primary:'8-2607_pdc',alternate:'8-2607_pds',place:'Limoges · CHU Dupuytren',published:'2026-12-08',version:44,
 terms:['limoges','chu de limoges','chu dupuytren','8-2607']
};
const publication=(version:number,value:string)=>({label:'Scope version '+version+' published',value});

export const frAdditionalSthemoEvidence:ReadonlyArray<LabEvidence>=[
 {id:'fr-cofrac-8-2607-sthemo',country:'FR',kind:'scope',title:limoges.place+' laboratory',
  observation:'The laboratory lists sthemO for D-dimer Liatest, fibrin monomers and selected anti-Xa methods. Its scope also lists a separate VIDAS D-dimer method.',
  boundary:'The scope names the sthemO family, not a specific analyzer model, reagent reference or lot. The same laboratory is responsible for a separate Quantra method in the operating theatre.',
  dates:[publication(limoges.version,limoges.published)],
  sources:[cofrac(limoges.primary,29,'D-dimer and fibrin monomer methods, page 29'),cofrac(limoges.primary,31,'Anti-Xa methods, page 31')],
  terms:[...limoges.terms,'lhem ahemo 0034','lhem ahemo 0045']},
 {id:'fr-cofrac-8-3093-sthemo',country:'FR',kind:'scope',title:'Saint-Lô · Centre Hospitalier laboratory',
  observation:'The scope lists two distinct sthemO instruments. The same pair appears on several method rows and is counted once. Selected rows record equipment changes in March 2025 and January 2026.',
  boundary:'The scope does not identify a specific sthemO model or current inventory. A separate 2017 fibrinogen reagent note names STA-Liquid FIB REF 00673; it does not identify a reagent lot or confirm later stock.',
  dates:[publication(36,'2026-10-15'),{label:'Equipment change on selected rows',value:'2025-03-18'},{label:'Separate equipment change on selected rows',value:'2026-01-26'}],
  sources:[cofrac('8-3093_pds',22,'Equipment changes and separate historical reagent note, page 22'),cofrac('8-3093_pds',24,'Additional method rows for the same instruments, page 24')],
  terms:['saint lo','saint-lo','8-3093','lab_ftr_hem_043']},
 {id:'fr-cofrac-8-3326-sthemo',country:'FR',kind:'scope',title:'Montluçon · Centre Hospitalier laboratory',
  observation:'The scope lists a sthemO D-dimer method and separately marks a VIDAS3 D-dimer method discontinued. Selected sthemO methods record an April 2025 equipment change.',
  boundary:'The change date belongs to the affected methods. The scope does not identify a sthemO model, instrument count, reagent reference or purchase.',
  dates:[publication(29,'2026-11-14'),{label:'Equipment change on selected rows',value:'2025-04-01'}],
  sources:[cofrac('8-3326_pds',14,'Separate D-dimer rows and selected equipment change, page 14'),cofrac('8-3326_pds',17,'Additional hemostasis methods, page 17')],
  terms:['montlucon','ch de montlucon','8-3326','labo en 2619']},
 {id:'fr-cofrac-8-3140-sthemo',country:'FR',kind:'scope',title:'Clermont-Ferrand · CHU Gabriel-Montpied laboratory',
  observation:'The Gabriel-Montpied scope lists sthemO for selected VWF antigen and fibrinogen antigen methods added after a 2025 move. It lists separate STAR method rows for fibrin monomers.',
  boundary:'Fibrinogen antigen and fibrin monomers are different tests. These entries do not assign the methods to another campus, identify an exact sthemO model or establish an installation date.',
  dates:[publication(59,'2026-12-05')],
  sources:[cofrac('8-3140_pdc',120,'VWF antigen method rows, page 120'),cofrac('8-3140_pdc',121,'Separate fibrinogen antigen and fibrin monomer methods, page 121')],
  terms:['clermont-ferrand','clermont ferrand','gabriel montpied','gabriel-montpied','8-3140']},
];

export const limogesQuantraEvidence:LabEvidence={
 id:'fr-cofrac-8-2607-quantra',country:'FR',kind:'scope',title:limoges.place+' operating theatre',
 observation:'This scope lists Quantra for point-of-care blood testing in the operating theatre, under method LHEM AHEMO 0142. The responsible laboratory also lists separate sthemO methods.',
 boundary:'The two source layouts repeat one Quantra method. They do not establish a cartridge reference, an instrument count, a purchase or the date it was installed.',
 dates:[publication(limoges.version,limoges.published)],
 sources:[cofrac(limoges.primary,32,'Quantra operating-theatre method, code-sorted scope, page 32'),cofrac(limoges.alternate,29,'Same Quantra method, site-sorted scope, page 29')],
 terms:[...limoges.terms,'lhem ahemo 0142'],
};
