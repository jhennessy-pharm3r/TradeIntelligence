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

const historicalEvents2016=[
  {number:'63914',entry:25,kind:'shareholder',issue:29,page:18,cve:'BORME-A-2016-29-08',
    recorded:'2016-02-04',published:'2016-02-12',target:'DIAGNOSTICA STAGO LUXEMBOURG SARL',
    link:'https://www.boe.es/borme/dias/2016/02/12/pdfs/BORME-A-2016-29-08.pdf#page=18'},
  {number:'451851',entry:26,kind:'registered-office',issue:215,page:15,cve:'BORME-A-2016-215-08',
    recorded:'2016-11-02',published:'2016-11-11',target:'Plaza Europa 9–11, floor 23, Torre Inbisa, L’Hospitalet de Llobregat',
    link:'https://www.boe.es/borme/dias/2016/11/11/pdfs/BORME-A-2016-215-08.pdf#page=15'},
] as const;

export function esBorme2016Evidence(route:Route){
  if(esBormeMode(route)!=='support'||!sameSheet)return [];
  const q=exactFold(route.q);
  if(!q||[modernSheet,modern.company].map(exactFold).includes(q))return historicalEvents2016;
  return historicalEvents2016.filter(n=>[n.number,esBormeNoticeQuery(n.number),n.cve,'I/A '+n.entry,n.target].map(exactFold).includes(q));
}
