import type {Route} from '../model.ts';

export const pallars={
 key:'HCPL-SU-O-21-0443',buyer:'Hospital Comarcal del Pallars',authority:'Gestió de Serveis Sanitaris',
 supplierSpellings:['DIAGNOSTICO STAGO, S.L.U.','DIAGNOSTICA STAGO, S.L.U.'],
 supplierId:'B86141009', signed:'2022-01-14', discrepancy:{awardAsPrinted:'2021-01-11', initiatedAsPrinted:'2021-09-13'},
 awardPublished:'2022-01-12',awardRegister:'2022-01-11',
 term:{start:'2022-02-01',end:'2024-03-31'},extensions:[
  {start:'2024-02-01',end:'2025-01-31',netCents:1734810,label:'Signed extension'},
  {start:'2025-02-01',end:'2026-01-31',netCents:1734810,label:'Register and later signed amendment'},
  {start:'2026-02-02',end:'2026-10-01',netCents:1156540,label:'Extension resolution'},
 ],
 execution:'https://contractaciopublica.cat/ca/detall-publicacio/d2837338-7d6a-97d1-1151-09a2eb37ec0a/300654648',
 extension2024:'https://contractaciopublica.cat/portal-api/descarrega-document/301894262/9A814B8ACFB3E76FA6EE103E94BE2A36#page=2',
 extension2026:'https://contractaciopublica.cat/portal-api/descarrega-document/301894267/37DCEAA70BCC9854758197E675C075AC#page=2',
 extension2026Signed:'https://contractaciopublica.cat/portal-api/descarrega-document/301894268/F2A1C05BDF5B8E5B6CEB30EEB58DE2B4#page=2',
 netCents:3469620,grossCents:4198240,
 source:'https://contractaciopublica.cat/portal-api/descarrega-document-antic/95673844/1b99345d1aa4271e9f3d50e654b3762b',
 refs:[
  {ref:'01163',line:'Prothrombin time',tests:16360,netCents:1276080},
  {ref:'00308',line:'APTT',tests:13530,netCents:1055340},
  {ref:'00673',line:'Fibrinogen',tests:780,netCents:70200},
  {ref:'00662',line:'D-dimer',tests:2400,netCents:1068000},
 ],
} as const;
export const berga={
 key:'SCC-23-2024',lot:3,buyer:'Hospital de Berga',authority:'Salut Catalunya Central',
 supplier:'DIAGNOSTICA STAGO SLU',supplierId:'B-86141009',
 recommended:'2025-03-21',awarded:'2025-04-10',formalizedLocal:'2025-05-22',publication:'2025-05-23',initialYears:3,possibleExtensionYears:2,netCents:6440760,grossCents:7793320,tenderGrossCents:7804500,
 award:'https://contractaciopublica.cat/portal-api/descarrega-document/301225768/88F895B0739FF33F399A250C8D6947C0#page=2',
 contract:'https://contractaciopublica.cat/portal-api/descarrega-document/301324967/EE82886517022B218EE13ABBDAEDCDF6#page=2',
 formalizationNotice:'https://contractaciopublica.cat/ca/detall-publicacio/fc2089a1-c59c-4c38-af48-6eb87ed8188c/300459931',
 tender:'https://contractaciopublica.cat/portal-api/descarrega-document/301033223/859D0413F1A02B7EE50351C745D62FB3#page=3',
} as const;

const key=(s:string)=>s.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\s+/g,' ').toLowerCase();
export function selectPallarsBerga(route:Route){
 if(route.record||(route.page!=='organization'&&route.page!=='products')||(route.jurisdiction&&route.jurisdiction!=='ES'))return;
 const q=key(route.q);
 const refs=pallars.refs.filter(r=>key(r.ref)===q);
 const common=['catalonia','catalunya','b86141009','b-86141009','diagnostica stago','diagnostica stago slu','diagnostica stago, s.l.u.'];
 const showsPallars=refs.length>0||(!q&&route.jurisdiction==='ES')||[...common,key(pallars.key),key(pallars.buyer),key(pallars.authority),'pallars'].includes(q);
 const showsBerga=(!q&&route.jurisdiction==='ES')||[...common,key(berga.key),key(berga.key+' lot 3'),key(berga.buyer),key(berga.authority),'berga'].includes(q);
 return {pallars:showsPallars,berga:showsBerga,refs:refs.length?refs:pallars.refs};
}
