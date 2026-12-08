import type {Route} from '../model.ts';
const register='https://smlouvy.gov.cz/smlouva/';
const instrumentContract=register+'soubor/38955444/BIOMEDICA_CS_KS_na_pristroj_dodavky_reagencii_a_spotrebniho_materialu_86-25.pdfREGISTR.pdf';
export const ikemSthemoCase={
 buyer:'Institut klinické a experimentální medicíny (IKEM)',buyerId:'00023001',
 seller:'BIOMEDICA ČS, s.r.o.',sellerId:'46342907',
 manufacturer:'Diagnostica Stago S.A.S.',model:'sthemO 301',annexCode:'DG-59018',
 concluded:'2025-01-27',published:'2025-01-28',
 instrument:{version:'31927348',nativeId:'29888888',reference:'IKEM/017301/2024/SVPO/01/01',
  analyzerCount:1,exclVat:1950000,inclVat:2359500,url:register+'31927348',
  scopeUrl:instrumentContract+'#page=2',annexUrl:instrumentContract+'#page=11'},
 supplies:{version:'31927352',nativeId:'29888892',reference:'IKEM/017301/2024/SVPO/01',
  exclVat:11500000,url:register+'31927352'},
} as const;

const exact=(value:string)=>value.trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/\s+/g,' ');
export function selectIkemSthemo(route:Route){
 if((route.page!=='products'&&route.page!=='organization')||route.record||(route.jurisdiction&&route.jurisdiction!=='CZ'))return null;
 const q=exact(route.q);
 const c=ikemSthemoCase;
 const keys=['IKEM',c.buyer,c.buyerId,c.seller,c.sellerId,c.model,c.annexCode,'Z2024-056261','PZ-2024-0000256',
  c.instrument.version,c.instrument.nativeId,c.instrument.reference,
  c.supplies.version,c.supplies.nativeId,c.supplies.reference];
 return ((q&&keys.map(exact).includes(q))||(!q&&route.jurisdiction==='CZ'))?c:null;
}
