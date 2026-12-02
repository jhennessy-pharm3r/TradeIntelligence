import snapshot from './eurostat-equipment.runtime.json' with {type:'json'};
import type {Route} from '../model.ts';
import type {AnalyticalRow,AnalyticalColumn,AnalyticalFacet,AnalyticalScope} from './analytical-table.ts';

export const eurostatEquipmentTableId='trade-eu-comext-equipment';
export const eurostatEquipmentTitle='Extra-EU27 equipment imports';
export const eurostatEquipmentMetadata=snapshot.snapshot;
export const eurostatEquipmentAudits=snapshot.audits;
const caveat='Two equipment categories only. Not a medical-device total or comparable to the U.S. FT900 series. No company, shipment, individual partner country, product classification or tariff inference.';

export const eurostatEquipmentColumns:readonly AnalyticalColumn[]=[
  {key:'equipment',label:'Equipment category',primary:true},
  {key:'statistical_year',label:'Statistical year'},
  {key:'value_eur',label:'Value (EUR)'},
  {key:'hs6_as_published',label:'Published HS6 subheading'},
];
export const eurostatEquipmentFacets:readonly AnalyticalFacet[]=[
  {key:'equipment',label:'Equipment category'},
  {key:'statistical_year',label:'Statistical year'},
];

export const eurostatEquipmentRows:readonly AnalyticalRow[]=snapshot.observations.map(row=>({
  id:'eurostat-ds045409-'+row.productCode+'-'+row.statisticalYear,
  cells:{equipment:row.productLabel,statistical_year:row.statisticalYear,value_eur:row.valueEuros,hs6_as_published:row.productCode},
}));

export const eurostatEquipmentScope:AnalyticalScope={
  cohort:'context',
  grain:'One published annual EUR value per equipment subheading in the fixed Extra-EU27 aggregate',
  releaseId:'ds045409-eurostat-2026-11-13',
  context:{publisher:eurostatEquipmentMetadata.publisher,dataflow:eurostatEquipmentMetadata.dataflow,
    dataflowVersion:eurostatEquipmentMetadata.edition,structureVersion:eurostatEquipmentMetadata.structureVersion,
    sourceUpdatedAsPrinted:eurostatEquipmentMetadata.sourceUpdated,sourceRetrievedOn:eurostatEquipmentMetadata.retrievedOn,
    reporter:eurostatEquipmentMetadata.reporter,partnerAggregate:eurostatEquipmentMetadata.partner,
    flow:'Imports',unit:eurostatEquipmentMetadata.valueUnit,valuation:eurostatEquipmentMetadata.valuation,
    periodStart:2021,periodEnd:2025},
  limit:caveat,
};

export function eurostatEquipmentContextScope(route:Route){
  if(route.page!=='trade')return 'other-page';
  if(route.record)return 'finding-selected';
  if(route.q.trim())return 'search-active';
  if(route.jurisdiction)return 'jurisdiction-selected';
  return 'visible';
}
