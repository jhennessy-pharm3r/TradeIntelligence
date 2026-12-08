import source from '../lanes/p0-uk-mhra-stago-registry/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

const term=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const all=new Set(['','stago','stago group','mhra','pard','uk responsible person']);
const alias:Readonly<Record<string,readonly string[]>>={
 '50493':['tcoag','tcoag ireland'],
 '49616':['hemosonics'],
 '55622':['biocytex','biocytex sarl'],
};
const profile=(row:typeof source.rows[number])=>[
 row.registryManufacturerName,String(row.registryManufacturerId),row.responsiblePerson,String(row.responsiblePersonRegistryId),
 ...(alias[String(row.registryManufacturerId)]??[]),
].map(term);
export function mhraRoleView(route:Route){
 if(route.page!=='regulation'||route.record||(route.jurisdiction!==''&&route.jurisdiction!=='GB'))return null;
 const query=term(route.q);
 const rows=all.has(query)?source.rows:source.rows.filter(r=>profile(r).includes(query));
 if(!rows.length||(!route.jurisdiction&&!query))return null;
 return {mode:route.jurisdiction==='GB'?'reader':'entry',captureDateUtc:source.captureDateUtc,rows,
  deviceGroupRows:rows.reduce((sum,r)=>sum+r.deviceGroupRows,0),
  nestedBrandNameRegistrationRows:rows.reduce((sum,r)=>sum+r.nestedBrandNameRegistrationRows,0)} as const;
}
