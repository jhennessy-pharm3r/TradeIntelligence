import data from '../lanes/p0-ca-mdall-licence-cohort/receipt.json' with {type:'json'};
import devicePins from '../lanes/p0-ca-mdall-licence-reader/device-source-pins.json' with {type:'json'};
import type {Route} from './model.ts';

const pins=data.requestPins as Record<string,{url:string;bytes:number;sha256:string}>;
const exactDevices=devicePins as Record<string,{url:string;bytes:number;sha256:string}>;
const normal=(v:string)=>v.trim().toLowerCase().replace(/\s+/g,' ');
const includes=(q:string,...values:Array<string|number>)=>values.some(value=>typeof value==='number'?String(value)===q:normal(value).includes(q));

const labels:Record<string,string>={I:'Issued / active',O:'Discontinued at renewal',C:'Cancelled'};
export const mdallStatus=(code:string)=>labels[code]??'Not shown';

export function selectCanadaLicenceCohort(route:Route){
  if(route.page!=='products'||route.jurisdiction!=='CA'||route.record)return;
  const q=normal(route.q);
  const exactPair=q.match(/^(\d+)\s*\/\s*(\d+)$/);
  const groups=data.companyCohorts.flatMap(company=>{
    const companyMatch=!q||includes(q,company.companyId,company.filedName);
    const licences=data.selectedExactLicenceRows.filter(row=>row.company_id===company.companyId).flatMap(licence=>{
      const number=licence.original_licence_no;
      const licenceMatch=companyMatch||includes(q,number,licence.licence_name);
      const devices=data.selectedExactDeviceRows.filter(device=>device.original_licence_no===number&&
        (exactPair?Number(exactPair[1])===number&&Number(exactPair[2])===device.device_id:
          licenceMatch||includes(q,device.device_id,device.trade_name)))
        .map(row=>({...row,source:exactDevices[String(row.device_id)]}));
      return devices.length||(!exactPair&&licenceMatch)?[{...licence,devices,source:pins['licence-'+number]}]:[];
    });
    return companyMatch||licences.length?[{...company,totalLicences:company.licences,licences,source:pins['licences-'+company.companyId]}]:[];
  });
  return groups.length?{groups,capturedOn:data.capturedUtcDate,hasQuery:!!q}:undefined;
}
