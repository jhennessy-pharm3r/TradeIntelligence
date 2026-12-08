import type {Route} from '../model.ts';

type Source = {label:string; href:string};
type Award = {
  key:string; buyer:string; locality:string; caseRef:string; contract?:string; sourceId:string;
  lot:number; title:string; supplier:string; nif?:string; awarded:string; formalized:string;
  published:string; netCents?:number; grossCents?:number; alternate:string[];
  notes:string[]; sources:Source[];
};

const boe='https://www.boe.es/boe/dias/';
const ted='https://ted.europa.eu/es/notice/';
const madrid='https://contratos-publicos.comunidad.madrid/medias/';
export const historicalSpainAwards: readonly Award[] = [
  {
    key:'cli-2013', buyer:"Consorci del Laboratori Intercomarcal", locality:'Vilafranca del Penedès',
    caseRef:'CLI 1/13',sourceId:'BOE-B-2014-9311',lot:4,title:'Laboratory supplies',
    supplier:'DIAGNOSTICA STAGO, SLU',awarded:'2013-09-16',formalized:'2013-10-21',published:'2014-03-15',
    netCents:63661476,alternate:['CLI'],
    notes:['The later BOE and EU notices repeat the same award. Neither confirms the exact reagent or device supplied.'],
    sources:[
      {label:'BOE award notice, page 1',href:boe+'2014/03/15/pdfs/BOE-B-2014-9311.pdf#page=1'},
      {label:'EU award notice, page 2',href:ted+'88241-2014/pdf#page=2'},
    ],
  },
  {
    key:'madrid-2017',buyer:'Hospital Central de la Cruz Roja',locality:'Madrid',
    caseRef:'P.A. HCCR 9/2016-SU',contract:'3/17',sourceId:'BOE-B-2017-19639',
    lot:6,title:'Coagulation reagents',supplier:'Diagnostica Stago, S.L.U.',
    awarded:'2017-02-09',formalized:'2017-03-03',published:'2017-03-28',grossCents:5917091,
    alternate:['HCCR 9/2016-SU','Cruz Roja','87068-2017'],
    notes:['The EU notice prints Diagnóstica Stago, S.A. and labels 9 February as contract conclusion. The Spanish notice calls it the award date and gives a separate formalization date. The file and lot match, but the different legal-name literals are preserved.',
    'The EU notice gives the award value for lot 6. The larger Spanish gazette total covers multiple lots.'],
    sources:[
      {label:'BOE award and formalization, page 1',href:boe+'2017/03/28/pdfs/BOE-B-2017-19639.pdf#page=1'},
      {label:'EU contract 3/17, page 3',href:ted+'87068-2017/pdf#page=3'},
    ],
  },
  {
    key:'cerdanya-2017',buyer:'Hospital de Cerdanya (AECT)',locality:'Puigcerdà',
    caseRef:'AECT HC 2017/05',sourceId:'BOE-B-2017-20718',lot:4,title:'Coagulation reagents',
    supplier:'Diagnostica Stago, S.A.U.',awarded:'2017-02-23',formalized:'2017-03-17',published:'2017-04-01',
    netCents:2421810,alternate:['Hospital de Cerdanya','Cerdanya','375276-2016'],
    notes:['The tender specifies coagulation reagents for this lot. The wider tender also covered equipment, but no analyzer was identified in this award. The buyer’s location does not establish any cross-border delivery.'],
    sources:[
      {label:'BOE award notice, page 1',href:boe+'2017/04/01/pdfs/BOE-B-2017-20718.pdf#page=1'},
      {label:'EU lot 4 specification, page 3',href:ted+'375276-2016/pdf#page=3'},
    ],
  },
  {
    key:'ceuta-2021',buyer:'Hospital Universitario de Ceuta',locality:'Ceuta',caseRef:'P.A. 2020/002/GCE',
    contract:'PA/2020/002/GCE',sourceId:'BOE-B-2021-19444',lot:10,title:'Aggregation study supplies',
    supplier:'Diagnostica Stago, S.L.U.',nif:'B86141009',awarded:'2021-02-23',formalized:'2021-03-22',
    published:'2021-04-22',netCents:2916000,grossCents:2916000,alternate:['2020/002/GCE'],
    notes:['The national notice gives 1 April 2021 as the effective date. It lists the same amount with and without taxes; this does not establish an exemption. The neighboring coagulation lots are separate.'],
    sources:[
      {label:'BOE lot 10, pages 4–5',href:boe+'2021/04/22/pdfs/BOE-B-2021-19444.pdf#page=4'},
      {label:'National formalization notice, page 7',href:'https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=FO94srWLxHCCfD749%2BD0hlx61ubUdarSkVXLhoaN94PGPpYa0jQJ81EdDkVtvBFDZof%2FEC75IWvLJY7OLtPJ9Eh5o8EtrSPIk68gbV0HuOo%3D&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=7'},
    ],
  },
  {
    key:'madrid-2021',buyer:'Hospital Central de la Cruz Roja',locality:'Madrid',
    caseRef:'P.A. HCCR 22/2020-SU',contract:'7/21',sourceId:'BOCM-20210614-43',lot:7,title:'Coagulation reagents',
    supplier:'Diagnostica Stago, S.L.U.',nif:'B86141009',awarded:'2021-04-30',formalized:'2021-05-26',published:'2021-06-14',
    netCents:6782785,grossCents:8207170,alternate:['HCCR 22/2020-SU','Cruz Roja','A/SUM-0044433/2020'],
    notes:['The initial term began 1 June 2021. The 18 May 2023 decision extended the same lot from 1 June 2023 through 31 May 2025 at the same stated amounts. It is not a new award.',
    'The award resolution lists €71,035.85 for 2022, while the signed contract lists €41,035.85. The signed allocations add to the agreed lot total; the resolution’s annual allocations do not. Neither figure establishes payment.',
    'The lot required two analyzers, not two confirmed installations.'],
    sources:[
      {label:'Signed lot 7 contract, page 2',href:madrid+'documento-formalizacion-contrato-dstago/download#page=2'},
      {label:'Award resolution annual allocation, page 2',href:madrid+'adjudicacion-contrato-2470/download#page=2'},
      {label:'Extension approval, page 1',href:madrid+'aprobacionprorrogapahccr22-2020-reactivoslaboratoriospdf/download#page=1'},
      {label:'Madrid gazette, page 2',href:'https://www.bocm.es/boletin/CM_Orden_BOCM/2021/06/14/BOCM-20210614-43.PDF#page=2'},
    ],
  },
];

const exact=(s:string)=>s.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ').toLowerCase();
export function selectHistoricalSpainAwards(route:Route){
  if(route.page!=='organization'||route.record||(route.jurisdiction&&route.jurisdiction!=='ES'))return [];
  const q=exact(route.q);
  if(!q)return route.jurisdiction==='ES'?historicalSpainAwards:[];
  return historicalSpainAwards.filter(a=>[a.buyer,a.locality,a.caseRef,a.contract,a.sourceId,a.supplier,a.nif,...a.alternate]
    .some(s=>s!==undefined&&exact(s)===q));
}
