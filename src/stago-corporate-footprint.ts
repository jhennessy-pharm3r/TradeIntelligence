import type {Route} from './model.ts';
import data from './stago-corporate-footprint.runtime.json' with {type:'json'};
export const footprint=data;
export function selectCorporateFootprint(route:Route){if(route.page!=='organization'||route.record||route.jurisdiction)return null;const q=route.q.trim().toLowerCase();return {events:data.events.filter(e=>!q||[e.entity,e.fact,String(e.year),e.id].some(v=>v.toLowerCase().includes(q))),addresses:data.addresses.filter(a=>!q||[a.id,a.name,a.address,a.country,a.category].some(v=>v.toLowerCase().includes(q)))};}
