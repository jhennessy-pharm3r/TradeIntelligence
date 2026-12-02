import receipt from '../lanes/j-f-ca-mdel-date-provenance/receipt.json' with {type:'json'};

const dates=receipt.chronology;
export const instrumentCommencement=dates.instrumentCommencementOn;
const dateCaptured=receipt.captureCompletedUtc.slice(0,10);
const {sources}=receipt;

export const mdelDateTimeline=[
  {id:'gazette-final',day:dates.registeredOn,kind:'Final instrument · Registration and section 10',
   text:'Registration starts the 180-day clock.',url:sources['gazette-final'].url,publisher:sources['gazette-final'].publisher},
  {id:'gazette-issue',day:dates.gazettePublishedOn,kind:'Official issue index · Part II, Vol. 160, No. 12',
   text:'The Gazette published and indexed the final instrument. Publication does not start this clock.',
   url:sources['gazette-issue'].url,publisher:sources['gazette-issue'].publisher},
  {id:'hc-earlier',day:dates.earlierBulletinOn,kind:'Earlier bulletin · date superseded',
   text:'The bulletin used publication and reported December 14, 2026. That date was corrected.',
   url:sources['hc-earlier'].url,publisher:sources['hc-earlier'].publisher},
  {id:'hc-correction',day:dates.correctionBulletinOn,kind:'Correction bulletin · corroboration',
   text:'The correction uses registration and confirms December 1, 2026.',url:sources['hc-correction'].url,publisher:sources['hc-correction'].publisher},
] as const;
export const mdelDateWitnesses=[
  {key:'gazette-final',label:'Final Gazette instrument'},
  {key:'gazette-issue',label:'Gazette issue index'},
  {key:'hc-earlier',label:'Earlier Health Canada bulletin'},
  {key:'hc-correction',label:'Health Canada correction'},
] as const;
export const mdelQuestionDays=[
  '2026-06-16',dates.gazettePublishedOn,'2026-10-29',dates.correctionBulletinOn,'2026-11-30',
  instrumentCommencement,dateCaptured,
];
export const mdelDateScope={
  id:dates.instrument,
  publisherDate:dates.gazettePublishedOn,
  capturedOn:dateCaptured,
  lawRights:sources['federal-law-reuse'].url,
  siteRights:sources['canada-site-terms'].url,
};
export type MdelDateResult='published-boundary'|'issue-index-only'|'superseded-bulletin'|'earlier-bulletin-only'
  |'correction-only'|'wrong-record-grain'|'insufficient';

/** Classifies only the exact public date witness, not a licence or law on a given day. */
export function assessMdelDateWitness(recordKind:unknown,witness:unknown,questionDay:unknown):MdelDateResult{
  if(recordKind==='device-record')return 'wrong-record-grain';
  if(recordKind!==dates.grain||typeof questionDay!=='string'||!mdelQuestionDays.includes(questionDay))return 'insufficient';
  const source=mdelDateTimeline.find(item=>item.id===witness);
  const publishedOn=source?.id==='gazette-final'?dates.gazettePublishedOn:source?.day;
  if(!publishedOn||questionDay<publishedOn)return 'insufficient';
  if(witness==='gazette-final')return 'published-boundary';
  if(witness==='gazette-issue')return 'issue-index-only';
  if(witness==='hc-correction')return 'correction-only';
  if(witness==='hc-earlier')return questionDay>=dates.correctionBulletinOn?'superseded-bulletin':'earlier-bulletin-only';
  return 'insufficient';
}
