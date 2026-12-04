import type {Claim,Source} from '../model.ts';

const prefix='at-evidence-window-';
const keys={from:prefix+'from',through:prefix+'through',access:prefix+'access'} as const;
const owns=(name:string)=>name.toLowerCase().startsWith(prefix);
type Access=Source['accessMethod'];
export const repositoryAccessOptions=[
  ['original-bytes','Original bytes verified'],
  ['official-index','Official index; original not verified'],
  ['first-party-record','Reviewed first-party record'],
] as const satisfies readonly (readonly [Access,string])[];
export type EvidenceRepositoryScope={from:string;through:string;access:Access|''};
export const emptyEvidenceRepositoryScope:EvidenceRepositoryScope={from:'',through:'',access:''};
export const hasEvidenceRepositoryScope=(scope:EvidenceRepositoryScope)=>!!(scope.from||scope.through||scope.access);
const allowedAccess=(value:string):value is Access=>repositoryAccessOptions.some(([key])=>key===value);
const decode=(part:string)=>decodeURIComponent(part.replace(/\+/g,' '));
const isEvidence=(hash:string)=>['#/evidence','#evidence'].includes(hash.split('?',1)[0]);

function daysInMonth(year:number,month:number){
  return month===2?(year%4===0&&(year%100!==0||year%400===0)?29:28):
    [4,6,9,11].includes(month)?30:31;
}
const recordDateParts=(value:string)=>{
  const match=/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if(!match)return;
  const [,y,m,d]=match,year=Number(y),month=Number(m),day=Number(d);
  if(!year||(m!==undefined&&(month<1||month>12))||(d!==undefined&&(day<1||day>daysInMonth(year,month))))return;
  return {y,m,d,year,month};
};
const fullDate=(value:string)=>!!recordDateParts(value)?.d;
export function validEvidenceRepositoryScope(scope:EvidenceRepositoryScope){
  return (!scope.from||fullDate(scope.from))&&(!scope.through||fullDate(scope.through))&&
    (!scope.from||!scope.through||scope.from<=scope.through)&&(!scope.access||allowedAccess(scope.access));
}

/** Decode each field before checking uniqueness. Never silently drop an invalid window or accept the first duplicate. */
export function readEvidenceRepositoryScope(hash:string):EvidenceRepositoryScope|null{
  if(!isEvidence(hash)||hash.indexOf('?')!==hash.lastIndexOf('?')||hash.includes('#',1))return null;
  const raw=hash.split('?',2)[1]??'';
  const values=new Map<string,string>();
  for(const field of raw?raw.split('&'):[]){
    const equals=field.indexOf('=');
    if(equals<1)return null;
    let name:string,value:string;
    try{name=decode(field.slice(0,equals));value=decode(field.slice(equals+1));}catch{return null;}
    if(!name||values.has(name)||/[\p{Cc}\p{Cf}]/u.test(name))return null;
    if(owns(name)&&!Object.values(keys).some(key=>key===name))return null;
    if(/^(q|country|record)$/i.test(name)&&!['q','country','record'].includes(name))return null;
    if(name==='q'&&(!value.trim()||value.length>160||/[\p{Cc}\p{Cf}]/u.test(value)))return null;
    if(name==='country'&&!/^[A-Z]{2}$/.test(value))return null;
    if(name==='record'&&!/^[a-z0-9][a-z0-9-]*$/.test(value))return null;
    values.set(name,value);
  }
  const from=values.get(keys.from),through=values.get(keys.through),access=values.get(keys.access);
  if(from!==undefined&&!fullDate(from)||through!==undefined&&!fullDate(through)||
    access!==undefined&&!allowedAccess(access)||from&&through&&from>through)return null;
  return {from:from??'',through:through??'',access:(access??'') as EvidenceRepositoryScope['access']};
}

function rewrite(href:string,scope:EvidenceRepositoryScope|null,resetPage=false){
  if(!isEvidence(href))return href;
  const raw=href.split('?',2)[1]??'';
  // Keep other controls' original bytes; they own their parsing and history.
  const fields=(raw?raw.split('&'):[]).filter(field=>{
    const split=field.indexOf('=');
    try{
      const name=decode(split<0?field:field.slice(0,split));
      return !owns(name)&&(!resetPage||!['at-published-evidence-page','at-evidence-sources-page'].includes(name));
    }catch{return true;}
  });
  if(scope)for(const key of Object.keys(keys) as (keyof typeof keys)[]){
    if(scope[key])fields.push(keys[key]+'='+encodeURIComponent(scope[key]));
  }else fields.push(prefix+'invalid=1');
  return '#/evidence'+(fields.length?'?'+fields.join('&'):'');
}

/** Carry Evidence-only controls on in-app Evidence links; malformed inputs stay blocked until an explicit reset. */
export function carryEvidenceRepositoryScope(href:string,currentHash:string){
  if(!isEvidence(currentHash)||!isEvidence(href))return href;
  return rewrite(href,readEvidenceRepositoryScope(currentHash));
}
export function writeEvidenceRepositoryScope(hash:string,scope:EvidenceRepositoryScope){
  return readEvidenceRepositoryScope(hash)&&validEvidenceRepositoryScope(scope)?rewrite(hash,scope,true):null;
}

export type EvidenceRepositoryReceipt={
  recorded_date_from:string|null;
  recorded_date_through:string|null;
  source_access_method:Access|null;
};
export function evidenceRepositoryReceipt(hash:string):EvidenceRepositoryReceipt|undefined{
  const scope=readEvidenceRepositoryScope(hash);
  if(scope&&hasEvidenceRepositoryScope(scope))return {
    recorded_date_from:scope.from||null,recorded_date_through:scope.through||null,source_access_method:scope.access||null,
  };
}

export const evidenceRecordDate=(claim:Pick<Claim,'date'|'corporateProfile'>)=>claim.date??claim.corporateProfile?.date??null;

function fitsWindow(value:string|null,scope:EvidenceRepositoryScope){
  if(!scope.from&&!scope.through)return true;
  const p=value?recordDateParts(value):undefined;
  if(!p)return false;
  // A month or year does not assert a precise day. Its full possible
  // interval must be inside the inclusive selected window.
  const first=p.y+'-'+(p.m??'01')+'-'+(p.d??'01');
  const last=p.y+'-'+(p.m??'12')+'-'+(p.d??String(p.m?daysInMonth(p.year,p.month):31).padStart(2,'0'));
  return (!scope.from||first>=scope.from)&&(!scope.through||last<=scope.through);
}

export function filterEvidenceRepositoryClaims<T extends Pick<Claim,'date'|'corporateProfile'|'sourceId'>>(
  claims:readonly T[],sources:readonly Pick<Source,'id'|'accessMethod'>[],scope:EvidenceRepositoryScope|null,
):T[]{
  if(!scope||!validEvidenceRepositoryScope(scope))return [];
  if(!hasEvidenceRepositoryScope(scope))return [...claims];
  const access=new Map(sources.map(source=>[source.id,source.accessMethod]));
  return claims.filter(claim=>(!scope.access||access.get(claim.sourceId)===scope.access)&&fitsWindow(evidenceRecordDate(claim),scope));
}
