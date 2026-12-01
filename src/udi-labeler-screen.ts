import reviewed from '../lanes/f-udi/source-receipt.json' with {type:'json'};

export const udiSnapshot = reviewed.snapshotDate;
export const udiScreenSources = reviewed.sources;

export const udiQuestions = {
  date: 'Hypothetical activity date',
  market: 'Commercial distribution of the hypothetical device',
  presentation: 'Finished medical device label or package',
  role: 'What does the hypothetical actor do?',
  applicability: 'Assumed applicability of the general baseline',
} as const;
type Field = keyof typeof udiQuestions;
export type UdiFacts = Partial<Record<Field,string>>;
const fields = Object.keys(udiQuestions) as Field[];

const ordinary = {
  date: udiSnapshot,
  market: 'us-interstate',
  applicability: 'ordinary-assumed',
} as const;
const expectedPresentation = ['device-label','device-package'];

export function screenUdiLabeler(input:unknown){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!fields.includes(k as Field)))
    return {status:'not-assessed',missing:[],unresolved:['Unsupported scenario fields; use the on-screen questions only.']} as const;
  const answers=input as UdiFacts;
  const missing=fields.filter(key=>!Object.hasOwn(answers,key)||answers[key]===''||answers[key]===undefined);
  const entered=(key:Field)=>!missing.includes(key);
  const unresolved:string[]=[];
  if(entered('date')&&answers.date!==ordinary.date)unresolved.push('The date is outside the checked regulatory snapshot.');
  if(entered('market')&&answers.market!==ordinary.market)unresolved.push('U.S. interstate commercial distribution has not been established for this hypothetical.');
  if(entered('presentation')&&!expectedPresentation.includes(answers.presentation!))unresolved.push('Only a finished device label or fixed-quantity device package is modeled; shipping containers and standalone software are outside this screen.');
  if(entered('role')&&answers.role!=='final-label')
    unresolved.push(answers.role==='contacts-only'?'Adding only distributor identity and contact details does not make the actor a labeler on that basis. Any other role is not assessed.':'Manufacture or distribution alone does not establish the person who causes the final device label to be applied, replaced or modified.');
  if(entered('applicability')&&answers.applicability!==ordinary.applicability)unresolved.push('Potential exceptions, alternatives, exclusions or regulatory timing and enforcement policies are unresolved. This screen does not determine them.');
  if(missing.length||unresolved.length)return {status:'not-assessed',missing,unresolved} as const;
  return {status:'conditional-reference',presentation:answers.presentation==='device-label'?'device label':'device package'} as const;
}
