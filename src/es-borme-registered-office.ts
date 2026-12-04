import local from '../lanes/b-c-j-es-borme-reader/runtime.json' with {type:'json'};
import modern from './es-borme-appointments.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function esBormeMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction===local.historicalObservation.jurisdiction)return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export function esBormeEvidence(route:Route){
  if(esBormeMode(route)!=='support')return undefined;
  const q=route.q.trim().toLowerCase();
  const {registry,registrySheetAsFiled,legalNameAsFiled,historicalRegisteredOfficeAsCorrected}=local.historicalObservation;
  const terms=['Spain','Barcelona','registered office',local.publisher,registry,registrySheetAsFiled,legalNameAsFiled,
    historicalRegisteredOfficeAsCorrected,local.capturedOnUtc,...local.notices.flatMap(n=>[
      n.cve,n.noticeNumber,'I/A '+n.entryNumber,n.recordedOn,n.publishedOn])];
  return !q||terms.some(field=>field.toLowerCase().includes(q))?local:undefined;
}

const exactFold=(value:string)=>value.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
const modernSheet=modern.sheet;
const sameSheet=modernSheet===local.historicalObservation.registrySheetAsFiled
  && modern.registry===local.historicalObservation.registry
  && modern.company===local.historicalObservation.legalNameAsFiled;
export const esBormeNoticeQuery=(noticeNumber:string)=>`BORME notice ${noticeNumber}`;

export function esBormeAppointmentEvidence(route:Route){
  if(esBormeMode(route)!=='support'||!sameSheet)return undefined;
  const q=exactFold(route.q);
  const full=!q||q===exactFold(modernSheet);
  const notices=full?modern.notices:modern.notices.filter(n=>[n.cve,esBormeNoticeQuery(n.noticeNumber)]
    .some(value=>exactFold(value)===q));
  if(!notices.length)return undefined;
  return {
    key:full?'full-sheet':notices[0].cve,
    exactNotice:!full,
    company:modern.company,
    registry:modern.registry,
    sheet:modernSheet,
    notices,
    publisher:modern.publisher,
    capturedOnUtc:modern.capturedOnUtc,
    attribution:modern.attribution,
    publisherHomepage:modern.publisherHomepage,
    reuseTermsUrl:modern.reuseTermsUrl,
  };
}
