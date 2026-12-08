import data from '../lanes/p0-ca-mdall-licence-cohort/receipt.json' with {type:'json'};
import devicePins from '../lanes/p0-ca-mdall-licence-reader/device-source-pins.json' with {type:'json'};
import identifierReceipt from '../lanes/p0-ca-mdall-exact-identifiers/receipt.json' with {type:'json'};
import identifierPins from '../lanes/p0-ca-mdall-exact-identifiers/pins.json' with {type:'json'};
import type {Route} from './model.ts';

const pins=data.requestPins as Record<string,{url:string;bytes:number;sha256:string}>;
const exactDevices=devicePins as Record<string,{url:string;bytes:number;sha256:string}>;
const idPins=identifierPins as Record<string,{url:string;bytes:number;sha256:string}>;
const normal=(v:string)=>v.trim().toLowerCase().replace(/\s+/g,' ');
const includes=(q:string,...values:Array<string|number>)=>values.some(value=>typeof value==='number'?String(value)===q:normal(value).includes(q));

const labels:Record<string,string>={I:'Issued / active',O:'Discontinued at renewal',C:'Cancelled'};
export const mdallStatus=(code:string)=>labels[code]??'Not shown';

function filedIdentifier(licence:number,device:number,company:number,label:string){
  const row=identifierReceipt.mdallIdentifierRows.find(r=>r.licence===licence&&r.device===device&&
    r.filedCompanyId===company&&r.filedDeviceLabel===label);
  const source=idPins['device-'+device];
  if(!row||!source)return;
  const model=identifierReceipt.commonModelString;
  const reference=identifierReceipt.catalogueReferenceMatches.find(r=>r.licence===licence&&r.reference===row.labelIdentifier);
  return {
    label:row.labelIdentifier,added:row.identifierAdded,ended:row.identifierEnded,url:source.url,
    comparison:licence===model.canadianLicence&&row.labelIdentifier===model.literal?
      {kind:'model' as const,url:idPins['us-di'].url,primaryDi:model.usPrimaryDi}:
      reference&&{kind:'catalogue' as const,url:idPins[reference.locator].url}
  };
}

export function selectCanadaLicenceCohort(route:Route){
  if(route.page!=='products'||route.jurisdiction!=='CA'||route.record)return;
  const q=normal(route.q);
  const exactPair=q.match(/^(\d+)\s*\/\s*(\d+)$/);
  const groups=data.companyCohorts.flatMap(company=>{
    const companyMatch=!q||includes(q,company.companyId,company.filedName);
    const licences=data.selectedExactLicenceRows.filter(row=>row.company_id===company.companyId).flatMap(licence=>{
      const number=licence.original_licence_no;
      const licenceMatch=companyMatch||includes(q,number,licence.licence_name);
      const devices=data.selectedExactDeviceRows.filter(device=>device.original_licence_no===number)
        .map(row=>({...row,source:exactDevices[String(row.device_id)],
          identifier:filedIdentifier(number,row.device_id,company.companyId,row.trade_name)}))
        .filter(device=>exactPair?Number(exactPair[1])===number&&Number(exactPair[2])===device.device_id:
          licenceMatch||includes(q,device.device_id,device.trade_name)||
            (!!device.identifier&&q===normal(device.identifier.label)));
      return devices.length||(!exactPair&&licenceMatch)?[{...licence,devices,source:pins['licence-'+number]}]:[];
    });
    return companyMatch||licences.length?[{...company,totalLicences:company.licences,licences,source:pins['licences-'+company.companyId]}]:[];
  });
  return groups.length?{groups,capturedOn:data.capturedUtcDate,hasQuery:!!q}:undefined;
}

export type CanadaLicenceView=NonNullable<ReturnType<typeof selectCanadaLicenceCohort>>;
