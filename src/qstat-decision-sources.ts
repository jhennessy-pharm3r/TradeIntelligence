import type {Route} from './model';

const decision='K251404';
const allowed=new Set(['k251404','quantra qstat cartridge','qstat cartridge']);
const agency='https://www.accessdata.fda.gov/cdrh_docs/reviews/K251404.pdf';
const applicant='https://www.accessdata.fda.gov/cdrh_docs/pdf25/K251404.pdf';
export const qstatDecisionReview={
  decision,
  decisionDate:'2025-08-25',
  checkedOn:'2026-12-08',
  reports:[
    {id:'agency-rot',publisher:'FDA reviewer',label:'ROTEM comparison',percent:99,compared:245,concordant:242,url:agency+'#page=13',page:'12–13'},
    {id:'applicant-rot',publisher:'HemoSonics applicant summary',label:'ROTEM comparison',percent:92,compared:null,concordant:null,url:applicant+'#page=10',page:'10'},
  ],
  study:{sites:7,obstetric:308,comparisonParticipants:14,url:agency+'#page=12'},
  teg:{comparisonSamples:60,sites:2,lysisNegativeOnly:57,url:agency+'#page=13'},
  reference:{participants:129,sites:3,clinicianReaders:9,url:agency+'#page=14'}
} as const;

export function qstatDecisionReviewFor(route:Route){
  if((route.page!=='products'&&route.page!=='regulation')||route.record||route.jurisdiction!=='US')return undefined;
  const q=route.q.trim().toLowerCase().replace(/\s+/g,' ');
  return allowed.has(q)?qstatDecisionReview:undefined;
}
