import {jurisdictions} from './regulatory-source-register.ts';

// This is the explicit context for a possible future assessment, not the
// issuer jurisdiction (country), map geography (geo), or a legal conclusion.
export const assessmentJurisdictionKey='assessment-jurisdiction';
const owner='#/regulation';

export type AssessmentJurisdiction=keyof typeof jurisdictions;
export type AssessmentJurisdictionScope=
  |{status:'absent'}
  |{status:'blocked';reason:'malformed'|'conflicting'|'invalid'}
  |{status:'exact';jurisdiction:AssessmentJurisdiction;assessment:'not-assessed'};

type LocalQuery={status:'local';fields:string[]};
type Query=LocalQuery|{status:'foreign'}|{status:'malformed'};

const decode=(value:string)=>decodeURIComponent(value.replace(/\+/g,' '));
const recognized=(value:unknown):value is AssessmentJurisdiction=>
  typeof value==='string'&&Object.hasOwn(jurisdictions,value);

function localQuery(hash:string):Query{
  const at=hash.indexOf('?');
  if((at<0?hash:hash.slice(0,at))!==owner)return {status:'foreign'};
  const raw=at<0?'':hash.slice(at+1);
  if(/[?#\p{Cc}\p{Cf}]/u.test(raw))return {status:'malformed'};
  return {status:'local',fields:raw?raw.split('&'):[]};
}

function parseField(field:string){
  const at=field.indexOf('=');
  return {key:decode(at<0?field:field.slice(0,at)),encodedValue:at<0?'':field.slice(at+1)};
}

const ownsKey=(key:string)=>key.toLowerCase()===assessmentJurisdictionKey;
const href=(fields:readonly string[])=>owner+(fields.length?'?'+fields.join('&'):'');
const append=(query:LocalQuery,value:AssessmentJurisdiction)=>href([...query.fields,assessmentJurisdictionKey+'='+value]);

/** Only the exact owning dashboard fragment may interpret this parameter.
 * Decoded duplicates poison the scope even if their values agree. */
export function readAssessmentJurisdiction(hash:string):AssessmentJurisdictionScope|null{
  const query=localQuery(hash);
  if(query.status==='foreign')return null;
  if(query.status==='malformed')return {status:'blocked',reason:'malformed'};
  try{
    const fields=query.fields.map(parseField);
    const matches=fields.filter(({key})=>ownsKey(key));
    if(matches.length>1)return {status:'blocked',reason:'conflicting'};
    // Reject malformed encoding rather than letting the URL parser replace it.
    for(const {encodedValue} of fields)decode(encodedValue);
    if(!matches.length)return {status:'absent'};
    const {key,encodedValue}=matches[0],value=decode(encodedValue);
    if(key!==assessmentJurisdictionKey||!recognized(value))return {status:'blocked',reason:'invalid'};
    return {status:'exact',jurisdiction:value,assessment:'not-assessed'};
  }catch{return {status:'blocked',reason:'malformed'};}
}

export function assessmentJurisdictionOptions(){
  return (Object.keys(jurisdictions) as AssessmentJurisdiction[])
    .map(code=>({code,label:jurisdictions[code]}));
}

/** Apply an intentional choice only inside the owning fragment. Invalid or
 * conflicting prior state requires an explicit reset; do not silently widen. */
export function selectAssessmentJurisdictionHref(currentHash:string,value:unknown){
  const current=readAssessmentJurisdiction(currentHash),query=localQuery(currentHash);
  if(!recognized(value)||!current||current.status==='blocked'||query.status!=='local')return null;
  if(current.status==='exact'&&current.jurisdiction===value)return currentHash;
  return append({...query,fields:query.fields.filter(field=>!ownsKey(parseField(field).key))},value);
}

/** Proposed for local navigation after the destination is built and validated
 * by its owner. Copies no source search, issuer, map, or reader parameters.
 * A different previous or destination selection is not an implicit reset. */
export function retainAssessmentJurisdictionHref(destinationHash:string,currentHash:string){
  const from=readAssessmentJurisdiction(currentHash),to=readAssessmentJurisdiction(destinationHash);
  if(!from||!to||from.status==='blocked'||to.status==='blocked')return null;
  if(to.status==='exact')return from.status==='exact'&&from.jurisdiction===to.jurisdiction?destinationHash:null;
  if(from.status==='absent')return destinationHash;
  return selectAssessmentJurisdictionHref(destinationHash,from.jurisdiction);
}

/** Remove only this selector, including duplicate/case-variant occurrences.
 * Unknown destinations and structurally malformed fragments still need their
 * owning route's reset. All unrelated parameters remain byte-for-byte intact. */
export function resetAssessmentJurisdictionHref(currentHash:string){
  const query=localQuery(currentHash);
  if(query.status!=='local')return null;
  try{
    const fields=query.fields.filter(field=>!ownsKey(parseField(field).key));
    if(fields.length===query.fields.length)return readAssessmentJurisdiction(currentHash)?.status==='absent'?currentHash:null;
    const target=href(fields);
    return readAssessmentJurisdiction(target)?.status==='absent'?target:null;
  }catch{return null;}
}
