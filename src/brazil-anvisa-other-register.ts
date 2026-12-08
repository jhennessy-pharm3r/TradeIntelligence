import type {Route} from './model.ts';
import receipt from '../lanes/d-j-br-anvisa-holder-equipment/receipt.json' with {type:'json'};
import other from '../lanes/d-j-br-anvisa-holder-equipment/other-registrations.json' with {type:'json'};

const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().replace(/\s+/g,' ');
export function brazilOtherRegister(route:Route){
 if(route.page!=='products'||route.jurisdiction!=='BR'||route.record)return;
 const q=normalize(route.q);
 const registrations=other.registrations.filter(x=>!q||[/^\d{11}$/.test(q)?x.key:normalize(x.label),normalize(x.technical),
   ...x.sourceRows.flatMap(s=>[normalize(s.legalManufacturer??''),normalize(s.reportedCountry??'')])]
   .some(v=>/^\d{11}$/.test(q)?v===q:v.includes(q)));
 return {registrations,total:other.scope.groups,sourceRows:other.scope.sourceRows,holder:other.exactHolder,
   latest:receipt.refresh.asShown,url:receipt.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].url,
   dictionaryUrl:receipt.sourcePins['dictionary.pdf'].url+'#page=5',sha256:receipt.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].sha256};
}
