import type {Route} from '../model.ts';

const madrid='https://contratos-publicos.comunidad.madrid';
const nacional='https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?';
const castile='https://jcyl.opendatasoft.com/api/explore/v2.1/catalog/datasets/contratos-ordinarios-sacyl/records';
const stago='Diagnostica Stago, S.L.U.';
export const spainCoagulation = [
  {key:'madrid-cruz-roja', name:'Hospital Central de la Cruz Roja', locality:'Madrid',
    tender:'A/SUM-044924/2025', contract:'A/SUM-044924/2025L07', local:'11/26', lot:8,
    alternate:['P.A. HCCR 23/2025-SU','HCCR 23/2025-SU','Cruz Roja','San José y Santa Adela'],
    signed:'2026-03-25', start:'2026-04-01', end:'2026-09-30', netCents:2412912, grossCents:2919625,
    supplier:stago, supplierNif:'B86141009',
    extension:{dated:'2026-09-17', signed:'2026-09-18', start:'2026-10-01',end:'2027-03-31',
      netCents:2412912,grossCents:2919625,portalNetCents:2412913},
    requirementCount:2,
    sources:[
      {label:'Signed contract 11/26, page 2', href:madrid+'/medias/contratodiagnosticastagopa232025anonimizadopdf/download#page=2'},
      {label:'Official gazette, lot 8 on page 2', href:'https://www.bocm.es/boletin/CM_Orden_BOCM/2026/04/14/BOCM-20260414-26.PDF#page=2'},
      {label:'Extension approval, page 1',href:madrid+'/medias/aprobacionprorrogapa23-2025-sureactivospdf/download#page=1'},
      {label:'Technical specification, page 27',href:madrid+'/medias/pptpahccr23-2025anonimizado0pdf/download#page=27'},
      {label:'Madrid procurement portal, results and execution',href:madrid+'/contrato-publico/suministro-reactivos-laboratorios-bioquimica-inmunoquimica-hematologia'},
    ]},
  {key:'aranda-santos-reyes', name:'Hospital de los Santos Reyes', locality:'Aranda de Duero',
    tender:'0024/2025/2005', contract:'4610018054', lot:5, alternate:['GAE Santos Reyes','Santos Reyes','Hospital Santos Reyes'],
    signed:'2025-12-01', start:'2025-12-01',end:'2029-02-28',netCents:13756013,grossCents:16644776,
    supplier:stago,supplierNif:'B86141009', supplyNetCents:11738538,rentalNetCents:2017475,regionalGrossCents:16645089,
    sources:[
      {label:'Signed Stago contract, page 4',href:nacional+'cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D&DocumentIdParam=44QhlSKyQHiL/WPBBT98N4D02B5I82i3VcusIRWi6wfFnxL8l5l0X/0NbyoxwogqY7K1yGtFJF1eD2hpVchMeuBOoyf7s2sQEsSv7tVbAQi1aXEvq3KHa/AEHgtDrQw0#page=4'},
      {label:'National formalization, lot 5 on pages 13–14',href:nacional+'DocumentIdParam=5MSS43bEJMPax05CaleOvK9Rl09n3Q0REnTiKaEJwLurSaj4efShF34sSeLLQuoCtNL5qbbY9wSGsgYD%2BW%2Bkb%2B6CwBBILx2ms3MTdoF36HjDdQD9RyhUmzT4jZ2In4zL&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=13'},
      {label:'Castilla y León public register, exact supplier ID',href:castile+'?where=nif_adjudicatario%20%3D%20%27B86141009%27&limit=100'},
    ]},
  {key:'ontinyent-stago-coagulation', name:'Hospital General d’Ontinyent', locality:'Ontinyent',
    tender:'PA SARA 583 2025', contract:'CONTPASARA5832025L1DSXO', lot:1,
    alternate:['Hospital General de Ontinyent','Hospital General d’Ontinyent','Xàtiva-Ontinyent'],
    signed:'2025-07-08', netCents:26030880, grossCents:31497365,
    supplier:stago,supplierNif:'B86141009',
    planned:{award:'2025-06-11',effective:'2025-08-01',signedStart:'2025-09-01',noticeStart:'2025-10-01',
      signedScheduleEnd:'2028-08-31',termMonths:36,optionalMonths:12,reportedOrigin:'France'},
    sources:[
      {label:'Award notice, page 3',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=6JJSoa5wp5lO%2BQ5TaESVRxV%2FKf6WzTBPV7twu%2BxxH95ExPTn5spdQmVoIM10nKUWHiS16DWuUOrKRxClqO6W0I2WZS4wsmCwNbAx5E2sdlCB0nvVKRzfe4rpHcnlPhSZ&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=3"},
      {label:'Formalization notice, page 3',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=xQcj7kwqWb7%2FXY7VxiuduTo8uEl46oqQok4w%2FPETOVZEJkr9%2FhHE4o%2B353o5QUPGnRCIPDSODNLYIAKDkuZsfbuR0ZtJ7taezg%2F7O%2FDeIZMZyAJWGsSt0OzTSTyw9JAs&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=3"},
      {label:'Formalization notice, execution schedule on page 1',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=xQcj7kwqWb7%2FXY7VxiuduTo8uEl46oqQok4w%2FPETOVZEJkr9%2FhHE4o%2B353o5QUPGnRCIPDSODNLYIAKDkuZsfbuR0ZtJ7taezg%2F7O%2FDeIZMZyAJWGsSt0OzTSTyw9JAs&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=1"},
      {label:'Signed contract, clauses five and six on page 2',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=M707QuwFykL5osqZtG%2BqRehym%2BGNDPurr8BIRoBCXn0vAzp%2BdVGBHag0Xxgs824jIyEgBdhrBFD4Vni4z0xTqJbt0AtQopqf7oxxEPtLIbcZyAJWGsSt0OzTSTyw9JAs&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=2"},
    ]},
  {key:'requena-stago-hemostasis', name:'Hospital General de Requena', locality:'Requena',
    tender:'422/2025', contract:'422/2025.LOTE 4', lot:4,
    alternate:['Hospital de Requena','P.A. 422/2025 LOTE 4','422/2025. LOTE 4'],
    signed:'2025-08-08', netCents:22188000, grossCents:26847480,
    supplier:stago,supplierNif:'B86141009',
    termFromFormalization:{award:'2025-07-04',effective:'2025-08-08',months:48},
    sources:[
      {label:'Award notice, lot 4 on pages 4–5',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=Ld3wHpDaVXvPoCQTNmVNzVNIgcLDMnyg0m85hvDDCmqMZs3RSM3a25CEyIdRO7VoVJCD5l%2FN5BvNKKG9vh0IS95hNvMCqp9C%2Bbjj9Q27Up4C1%2FzDIE0Kw%2FPWNnLS0Z0z&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=4"},
      {label:'Formalization notice, lot 4 on pages 4–5',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=6VXvTfXyQ871JXbyewrqu5U4wxGB5S5swqn40%2FqaPZNvH4kqHC4H0Agu7hwPL128ARugBlfRFQoin%2B4VfOT2%2FCGgVvgUQkf2anwPp6C2JaN7QB3HKyQaFUExmUVQCerk&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=4"},
      {label:'Signed contract, price on page 2',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=1z%2BVHSw12kmnz4VyvaG3%2FdZxEohiFLLL9oLJjafrsL09YDUO2h6Ky6uqRbGKokrNohQM9nF7qn31tQzJWqryKn8gUj9FApFmRxkLAM%2FLi2RJOVDbGCDM%2BMigrvuVS7Rv&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=2"},
      {label:'Signed contract, term on page 3',href:"https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=1z%2BVHSw12kmnz4VyvaG3%2FdZxEohiFLLL9oLJjafrsL09YDUO2h6Ky6uqRbGKokrNohQM9nF7qn31tQzJWqryKn8gUj9FApFmRxkLAM%2FLi2RJOVDbGCDM%2BMigrvuVS7Rv&cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D#page=3"},
    ]},
] as const;

const exact=(s:string)=>s.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ').toLowerCase();
export function selectSpainCoagulation(route:Route){
  if(route.page!=='organization'||route.record||(route.jurisdiction&&route.jurisdiction!=='ES'))return [];
  const query=exact(route.q);
  if(!query)return route.jurisdiction==='ES'?spainCoagulation:[];
  return spainCoagulation.filter(row=>[row.name,row.locality,row.tender,row.contract,row.supplier,row.supplierNif,
    ...row.alternate,...('local' in row?[row.local]:[])].map(exact).includes(query));
}
