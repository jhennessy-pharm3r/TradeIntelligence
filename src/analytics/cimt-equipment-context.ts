import snapshot from './cimt-equipment.runtime.json' with {type:'json'};
import type {Route} from '../model.ts';
import type {AnalyticalRow,AnalyticalColumn,AnalyticalFacet,AnalyticalScope} from './analytical-table.ts';

export const cimtEquipmentData=snapshot;
export const cimtEquipmentAnnualId='trade-ca-cimt-equipment-annual';
export const cimtEquipmentMonthlyId='trade-ca-cimt-equipment-monthly';
const captions={
  '901811':'Electrocardiograph equipment',
  '901812':'Ultrasonic scanning equipment',
} as const;
const fields=[
  {key:'origin',label:'Reported country of origin'},
  {key:'equipment',label:'Equipment category'},
  {key:'value_cad',label:'Value (CAD)'},
  {key:'hs6_as_published',label:'Published HS6 subheading',defaultVisible:false},
] as const;
export const cimtAnnualColumns:readonly AnalyticalColumn[]=[
  {key:'year',label:'Reference year',primary:true},...fields,{key:'months_observed',label:'Months observed (of 12)'},
];
export const cimtMonthlyColumns:readonly AnalyticalColumn[]=[
  {key:'month',label:'Reference month',primary:true},...fields,
  {key:'year',label:'Reference year',defaultVisible:false},{key:'availability',label:'Value availability',defaultVisible:false},
];
export const cimtEquipmentFacets:readonly AnalyticalFacet[]=[
  {key:'origin',label:'Reported country of origin'},
  {key:'equipment',label:'Equipment category'},
  {key:'year',label:'Reference year'},
];
const cellsFor=(row:(typeof snapshot.months)[number]|(typeof snapshot.years)[number])=>{
  const origin=snapshot.snapshot.origins[row.reportedOrigin as keyof typeof snapshot.snapshot.origins];
  const equipment=captions[row.productCode as keyof typeof captions];
  if(!origin||!equipment)throw Error('Unknown CIMT projection selector');
  return {origin,equipment,value_cad:row.valueCad,hs6_as_published:row.productCode};
};
export const cimtAnnualRows:readonly AnalyticalRow[]=snapshot.years.map(row=>({
  id:`cimt-${row.year}-${row.reportedOrigin}-${row.productCode}`,
  cells:{...cellsFor(row),year:row.year,months_observed:row.monthsObserved},
}));
export const cimtMonthlyRows:readonly AnalyticalRow[]=snapshot.months.map(row=>({
  id:`cimt-${row.month}-${row.reportedOrigin}-${row.productCode}`,
  cells:{...cellsFor(row),month:row.month,year:Number(row.month.slice(0,4)),availability:row.valueCad===null?'Unknown':'Observed'},
}));
const shared={
  cohort:'context',releaseId:'statcan-cimt-2024-2025-capture-2026-12-02',
  context:{publisher:snapshot.snapshot.publisher,dataset:'Canadian International Merchandise Trade (CIMT)',
    retrievedOnUtc:snapshot.snapshot.capturedOnUtc,reportingArea:snapshot.snapshot.reportingArea,
    originScope:'France and Germany',originRole:snapshot.snapshot.originRole,
    valueUnit:snapshot.snapshot.valueUnit,valuation:snapshot.snapshot.valuation,
    derivation:snapshot.snapshot.derivation,licence:snapshot.snapshot.licence.name,
    sourceReceiptSha256:snapshot.snapshot.sourceSha256,
    sourceMember2024:snapshot.archives[0].members[0].path,sourceMember2025:snapshot.archives[1].members[0].path,
    vintage2024HttpLastModifiedUtc:snapshot.archives[0].httpLastModifiedUtcAtCapture,
    vintage2025HttpLastModifiedUtc:snapshot.archives[1].httpLastModifiedUtcAtCapture},
  limit:'Selected categories and reported origins only. Unknown is not zero. Not company trade, routes, shipment counts, importer roles, product mapping, tariff evidence or a series comparable to U.S. FT900 or Eurostat.',
} as const;
export const cimtAnnualScope:AnalyticalScope={...shared,
  grain:'One derived annual CAD value per reference year, reported origin and published equipment category; null unless all 12 monthly slots observed'};
export const cimtMonthlyScope:AnalyticalScope={...shared,
  grain:'One monthly slot per reference month, reported origin and published equipment category; value derived only from selected published clearance rows'};

export function cimtEquipmentContextScope(route:Route){
  if(route.page!=='trade')return 'other-page';
  if(route.record)return 'finding-selected';
  if(route.q.trim())return 'search-active';
  if(route.jurisdiction)return 'jurisdiction-selected';
  return 'visible';
}
