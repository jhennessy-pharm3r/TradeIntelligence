import {canadaEquipmentEvidence} from './canada-mdall-equipment.ts';
import {brazilEquipmentEvidence} from './brazil-anvisa-equipment.ts';
import {tfdaInstrumentEvidence} from './tfda-instrument-evidence.ts';
import {administrativeRegisterView} from './administrative-instrument-register.ts';
import italy from '../lanes/d-j-it-rdm-instruments/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export {italy as italyProductRegister};

export type RegisterJurisdiction='CA'|'BR'|'TW'|'IT';
type Stamp={label:string;value:string};
type Definition={
  jurisdiction:RegisterJurisdiction;country:string;entry:string;dataset:string;grain:string;
  singular:string;plural:string;limit:string;
  project:(route:Route,explicitJurisdiction:string)=>{count:number;publisher:string;stamps:Stamp[]}|undefined;
};

const registers:Definition[]=[
  {
    jurisdiction:'CA',country:'Canada',entry:'View Canada equipment source companions',
    dataset:'Medical Devices Active Licence Listing (MDALL)',grain:'One exact licence and device pair',
    singular:'licence–device record',plural:'licence–device records',
    limit:'Licence and device dates are separate; a removal does not establish licence end or current status.',
    project:route=>{
      const v=canadaEquipmentEvidence(route);
      return v&&{count:v.displayedTotal,publisher:v.publisher,stamps:[{label:'Responses captured',value:v.retrievedOn}]};
    }
  },
  {
    jurisdiction:'BR',country:'Brazil',entry:'View Brazil supporting equipment evidence',
    dataset:'Produtos para Saúde Registrados no Brasil',grain:'One reviewed registration row',
    singular:'registration row',plural:'registration rows',
    limit:'Reported roles and dated rows do not establish current authorization, affiliation or trade.',
    project:route=>{
      const v=brazilEquipmentEvidence(route);
      return v&&{count:v.rows.length,publisher:v.publisher,stamps:[{label:'Latest reviewed CSV capture (UTC)',value:v.holderSnapshot.retrievedOnUtc},
        {label:'Earlier reviewed CSV capture (UTC)',value:v.csvRetrievedUtc.slice(0,10)}]};
    }
  },
  {
    jurisdiction:'IT',country:'Italy',entry:'View Italy Ministry of Health instrument register records',
    dataset:italy.datasetTitle,grain:'One device identifier and reported type pair',
    singular:'type-and-identifier record',plural:'type-and-identifier records',
    limit:'Initial notification is not licence issue, approval or current availability.',
    project:(route,explicitJurisdiction)=>{
      const v=administrativeRegisterView(italy,route,explicitJurisdiction);
      return v.mode==='supporting'?{count:v.rows.length,publisher:italy.publisher,
        stamps:[{label:'Source report date',value:italy.sourceReportDate},{label:'Original captured (UTC)',value:italy.retrievedOn}]}:undefined;
    }
  },
  {
    jurisdiction:'TW',country:'Taiwan',entry:'View Taiwan FDA instrument records',
    dataset:'Medical Device License Data Set',grain:'One licence ID, not separate rows from paired source locators',
    singular:'licence ID',plural:'licence IDs',
    limit:'Filed issue dates do not establish current authorization or the same model in another market.',
    project:route=>{
      const v=tfdaInstrumentEvidence(route);
      return v&&{count:v.rows.length,publisher:v.publisher,
        stamps:[{label:'Archive packaged',value:v.archivePackagingDate},{label:'Original captured (UTC)',value:v.retrievedOn}]};
    }
  },
];
export function productRegisterCoverage(route:Route){
  if(route.page!=='products'||route.record)return [];
  return registers.flatMap(({project,...record})=>{
    if(route.jurisdiction&&route.jurisdiction!==record.jurisdiction)return [];
    const target={...route,jurisdiction:record.jurisdiction};
    const baseline=project({...target,q:''},route.jurisdiction),matching=project(target,route.jurisdiction);
    if(!baseline||!matching)return [];
    return [{...record,source:baseline.publisher,stamps:baseline.stamps,
      reviewed:baseline.count,inView:matching.count,target}];
  });
}
