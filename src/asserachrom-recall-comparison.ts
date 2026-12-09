import type {Route} from './model.ts';
import reviewed from '../lanes/c-g-fda-recall/recall-runtime.json' with {type:'json'};

export const asserachromScope={ref:'00615',lot:'271288',di:'03607450006155',usEvent:'98163',usNumber:'Z-1084-2026',usSource:'217753',caNumber:'RA-81397',dkNumber:'2025121247',manufacturerAction:'RC-25-0052'} as const;
const s=asserachromScope;
const records=[
 {country:'US',name:'U.S. FDA',role:'Class II product recall',reference:s.usNumber,date:'2026-01-14',url:'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRes/res.cfm?id=217753',match:'Catalogue number, lot and full UDI'},
 {country:'CA',name:'Health Canada',role:'Type II health product recall',reference:s.caNumber,date:'2025-12-23',url:'https://recalls-rappels.canada.ca/en/alert-recall/asserachromr-hpia',match:'Catalogue number and lot; no UDI printed'},
 {country:'DK',name:'Danish Medicines Agency',role:'Manufacturer withdrawal notice hosted by the regulator',reference:s.dkNumber,date:'2025-12-08',url:'https://laegemiddelstyrelsen.dk/da/udstyr/sikkerhedsmeddelelser/2025/12/diagnostica-stago-tilbagetraekker-asserachrom-hpia-lot-271288/',match:'Catalogue number, lot and full UDI'}
] as const;
const qs=new Set([s.ref,s.lot,s.di,s.usEvent,s.usNumber,s.caNumber,s.dkNumber,s.manufacturerAction,'Asserachrom HPIA','Asserachrom® HPIA'].map(x=>x.toLowerCase()));
export const asserachromComparisonRoute=(jurisdiction='',q=s.lot):Route=>({page:'regulation',q,jurisdiction,record:''});

export function asserachromRecallComparison(route:Route){
 if(route.record||!['regulation','products'].includes(route.page)||!['','US','CA','DK'].includes(route.jurisdiction)||!qs.has(route.q.trim().toLowerCase().replace(/\s+/g,' ')))return;
 const linked=reviewed.records.filter(r=>r.eventId===s.usEvent&&r.recallNumber===s.usNumber&&r.cfresId===s.usSource&&r.fei==='2245451');
 if(linked.length!==1)return;
 return {records:records.filter(r=>!route.jurisdiction||route.jurisdiction===r.country),date:linked[0].initiated};
}
