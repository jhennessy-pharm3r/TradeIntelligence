import type {Route} from './model.ts';
import {brazilEquipmentEvidence} from './brazil-anvisa-equipment.ts';
import {canadaEquipmentEvidence,canadaInstrumentSourcePin} from './canada-mdall-equipment.ts';
import {supportingAccessGudidEvidence} from './accessgudid-destiny.ts';
import {selectListingDirectory} from './stago-listing-directory.ts';

const cases=[
  {key:'destiny-plus',label:'Destiny Plus',br:'81457600004',di:'05391521421029',usFiling:'registration-index-0339',usExtra:'registration-index-0143',ca:'63771/240324',prefix:'AMAX DESTINY PLUS COAGULATION ANALYZER'},
  {key:'kc1-delta',label:'KC1 Delta',br:'81457600006',di:'05391521421005',usFiling:'registration-index-0340'},
  {key:'kc4-delta',label:'KC4 Delta',br:'81457600005',di:'05391521421012',usFiling:'registration-index-0341'},
  {key:'dt-100',label:'DT 100',br:'81457600059',prefix:'INSTRUMENTO DE HEMOSTASIA - DT 100'},
] as const;

const scoped=(route:Route,jurisdiction:'BR'|'US'|'CA',q:string):Route=>({...route,jurisdiction,q});
const clean=(value:string)=>value.trim().toLowerCase().replace(/[®™]/g,'').replace(/\bkc\s+(?=\d)/g,'kc').replace(/\s+/g,' ');
type Case=(typeof cases)[number];
const prop=<T extends Case,K extends string>(item:T,key:K):string|undefined=>
  key in item?String(item[key as keyof T]):undefined;

export function selectTcoagFilingComparison(route:Route){
  if(route.page!=='products'||route.record||!route.q.trim()||(route.jurisdiction&&!['BR','US','CA'].includes(route.jurisdiction)))return;
  const q=clean(route.q);
  const record=cases.find(c=>[c.label,c.br,prop(c,'di'),prop(c,'ca'),prop(c,'prefix')].some(value=>value&&clean(value)===q));
  if(!record)return;
  const br=brazilEquipmentEvidence(scoped(route,'BR',record.br))?.rows.find(row=>row.registrationNumberAsShown===record.br);
  if(!br)return;
  const di=prop(record,'di'),us=di?supportingAccessGudidEvidence(scoped(route,'US',di)).find(row=>row.identity.primaryDi===di):undefined;
  const listingIds=new Set([prop(record,'usFiling'),prop(record,'usExtra')].filter(Boolean));
  const listings=listingIds.size?(selectListingDirectory(scoped(route,'US',record.label))??[])
    .filter(row=>listingIds.has(row.id)).map(row=>({id:row.id,fei:String(row.cells.fei),label:String(row.cells.label),
      establishment:String(row.cells.establishment),reportedRole:String(row.cells.roles),detailHref:row.detail?.href})):[];

  const ca=prop(record,'ca');
  const canada=ca?canadaEquipmentEvidence(scoped(route,'CA',ca)):undefined;
  const caRow=canada?.additionalEquipment.find(({device})=>device.original_licence_no===63771&&device.device_id===240324);
  const caCompany=canada?.instrumentCompanies.find(company=>company.company_id===caRow?.filedCompanyId);
  const include=(country:string)=>!route.jurisdiction||route.jurisdiction===country;
  if((route.jurisdiction==='US'&&!us)||(route.jurisdiction==='CA'&&!caRow))return;
  return {
    key:record.key,label:record.label,
    choices:[{country:'BR',label:'Brazil registration',query:record.br},
      ...(us?[{country:'US',label:'U.S. label and filings',query:us.identity.primaryDi}]:[]),
      ...(ca?[{country:'CA',label:'Canada licence and device record',query:ca}]:[])],
    br:include('BR')?br:undefined,
    us:include('US')?us:undefined,
    listings:include('US')?listings:[],
    canada:include('CA')&&caRow&&caCompany?{device:caRow.device,licence:caRow.licence,company:caCompany.company_name,source:canadaInstrumentSourcePin(caRow.deviceSource.sourceKey)?.url}:undefined,
    historicUs:include('US')&&record.key==='destiny-plus'?{application:'K021162',date:'2002-08-30',applicant:'Sigma Diagnostics',
      label:'AMAX Destiny Coagulation Analyzer',catalogue:'A9474',
      source:'https://www.accessdata.fda.gov/cdrh_docs/pdf2/K021162.pdf#page=3'}:undefined,
  };
}
