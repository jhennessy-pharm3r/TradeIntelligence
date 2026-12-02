import receipt from '../lanes/b-i-thrombinoscope-acquisition/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

const {namedAcquisitionStatement:statement,yearOnlyContext:history}=receipt;

function reviewedSource(fileName:string){
  const source=receipt.sources.find(row=>row.fileName===fileName);
  if(!source)throw new Error('Missing reviewed acquisition source');
  return {locator:source.locator,bytes:source.bytes,sha256:source.sha256};
}

const entry={
  reportedAcquirer:statement.reportedAcquirerAsPrinted,
  target:statement.targetCompanyAsPrinted,
  reviewedOn:receipt.capturedOnUtc,
  observations:[
    {label:'Stago U.S. publication dateline',host:'Stago U.S.',date:statement.firstPartyHostDateline,
      note:'Stago reported that it had finalized the named acquisition.',source:reviewedSource('issuer-us.html')},
    {label:'Issuer-attributed press copy dateline',host:'Third-party PR host',date:statement.thirdPartyCarriedCopyDateline,
      note:'A copy of the completion statement, not independent corroboration.',source:reviewedSource('issuer-pr-carriage.html')},
    {label:'Stago Group timeline year',host:'Stago Group',date:String(history.reportedYear),
      note:`${history.timelineNames.join(' and ')} (combined milestone; year only).`,source:reviewedSource('issuer-timeline.html')},
  ],
} as const;

export function thrombinoscopeAcquisition(route:Route){
  if(route.page!=='organization'||route.jurisdiction||route.record)return;
  const query=route.q.trim().toLowerCase();
  if(query&&![entry.reportedAcquirer,entry.target,...entry.observations.flatMap(o=>[o.label,o.host,o.date,o.note])]
    .some(field=>field.toLowerCase().includes(query)))return;
  return entry;
}
