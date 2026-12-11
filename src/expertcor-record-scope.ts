import type {Route} from './model.ts';
import source from '../lanes/d-i-dsrv-expertcor-udi-20261211/receipt.json' with {type:'json'};

export const expertCorEvidence=source;

export function selectExpertCorScope(route:Route){
 if(route.page!=='products'||route.record)return null;
 const q=route.q.trim().toLowerCase().replace(/®/g,'').replace(/\s+/g,' ');
 const broad=q==='expertcor routine';
 const us=(broad||q===source.northAmerica2025.catalogueReference||q===source.nlmRecord.deviceIdentifier)&&['','US'].includes(route.jurisdiction);
 const global=(broad||q===source.global2024.catalogueReference)&&!route.jurisdiction;
 return us||global?{us,global}:null;
}
