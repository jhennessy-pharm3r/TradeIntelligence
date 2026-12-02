import local from '../lanes/d-j-tfda-instruments/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function tfdaInstrumentMode(route:Route){
  if(route.page!=='products'||route.record)return 'none';
  if(route.jurisdiction===local.jurisdiction)return 'supporting';
  return route.jurisdiction===''?'entry':'none';
}

export function tfdaInstrumentEvidence(route:Route){
  if(tfdaInstrumentMode(route)!=='supporting')return;
  const q=route.q.trim().toLowerCase();
  const {records,...provenance}=local;
  return {...provenance, rows:records.filter(row=>!q || q===row.licenceIdAsFiled ||
    row.englishLabelAsFiled.toLowerCase().includes(q) ||
    row.manufacturerAsFiled.toLowerCase().includes(q))};
}
