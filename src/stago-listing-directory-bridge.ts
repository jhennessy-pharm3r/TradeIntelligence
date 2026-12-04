import type {Route} from './model.ts';
import {facilityArchive,selectFacilityEvidence,type FacilityEvidenceRecord} from './fda-facility-evidence.ts';
import {selectFdaListingEvidence} from './fda-listing-evidence.ts';
import directory from './stago-listing-directory.runtime.json' with {type:'json'};
import proof from './stago-listing-directory-bridge.runtime.json' with {type:'json'};

export const fdaFilingNameParam='at-fda-filing-name';
const validNumericId=/^[1-9]\d{0,9}$/;
const directoryTableParam=/^at-stago-registration-directory-(?:search|sort|direction|f-(?:fei|country|code)|page|size|columns)$/;
type DirectoryRow=(typeof directory.rows)[number];
type Evidence=NonNullable<ReturnType<typeof selectFdaListingEvidence>>;
type FilingProof={directoryId:string;fei:string;listingId:string;fileId:string;nameId:string;locators:readonly [number,number,number]};

function decode(row:readonly unknown[]):FilingProof|undefined {
  if(row.length!==6)return;
  const [directoryId,fei,listingId,fileId,nameId,locators]=row;
  if(typeof directoryId!=='string'||!/^registration-index-\d{4}$/.test(directoryId)||
     typeof fei!=='string'||!validNumericId.test(fei)||
     typeof listingId!=='string'||!validNumericId.test(listingId)||
     typeof fileId!=='string'||!validNumericId.test(fileId)||
     typeof nameId!=='string'||!validNumericId.test(nameId)||
     !Array.isArray(locators)||locators.length!==3)return;
  const [listing,code,name]:unknown[]=locators;
  if(typeof listing!=='number'||!Number.isSafeInteger(listing)||listing<2||
     typeof code!=='number'||!Number.isSafeInteger(code)||code<2||
     typeof name!=='number'||!Number.isSafeInteger(name)||name<2)return;
  return {directoryId,fei,listingId,fileId,nameId,locators:[listing,code,name]};
}

type LinkedFiling={row:Evidence['rows'][number];label:Evidence['rows'][number]['labels'][number];directoryId:string;directoryHref:string};
function exactFiling(link:FilingProof,row:DirectoryRow,evidence:Evidence):LinkedFiling|undefined {
  if(link.directoryId!==row.id||link.fei!==row.fei||row.facilityRecord!=='fda-facility-'+link.fei||
     evidence.fei!==link.fei||proof.productCode!==row.code||evidence.productCode!==row.code||
     directory.upstream.commit!==proof.directoryCommit||directory.upstream.sourceDate!==proof.packagedOn||
     evidence.packagedOn!==proof.packagedOn||proof.archiveFingerprints.length!==4||evidence.archives.length!==4||
     new Set(proof.archiveFingerprints.map(p=>p.member)).size!==4||
     !proof.archiveFingerprints.every(p=>evidence.archives.some(a=>a.member===p.member&&a.sha256===p.sha256)))return;
  const [listingRecord,codeRecord,nameRecord]=link.locators;
  const matches=evidence.rows.filter(candidate=>
    candidate.id===link.listingId&&candidate.fileId===link.fileId&&candidate.productCode===row.code&&
    candidate.listingRecord===listingRecord&&candidate.codeRecord===codeRecord);
  if(matches.length!==1)return;
  const labels=matches[0].labels.filter(label=>label.id===link.nameId&&label.archiveRecord===nameRecord&&label.text===row.label);
  if(labels.length!==1)return;
  return {row:matches[0],label:labels[0],directoryId:link.directoryId,directoryHref:'#/products?country=US&at-stago-registration-directory-search='+link.directoryId};
}

const all=proof.links.flatMap(raw=>{const link=decode(raw);return link?[link]:[];});
const directoryRows=new Map(directory.rows.map(row=>[row.id,row]));
const facilities=selectFacilityEvidence({page:'organization',jurisdiction:'US',record:'',q:''});
const snapshots=new Map(facilities.map(record=>[record.fei,selectFdaListingEvidence(record,facilityArchive.sha256)]));
const byDirectory=new Map<string,FilingProof>();
const byName=new Map<string,FilingProof>();
for(const link of all){
  // No selection is chosen when either reviewed link key is ambiguous.
  if(all.filter(other=>other.directoryId===link.directoryId).length!==1||
     all.filter(other=>other.nameId===link.nameId).length!==1)continue;
  const row=directoryRows.get(link.directoryId), evidence=snapshots.get(link.fei);
  if(!row||!evidence||!exactFiling(link,row,evidence))continue;
  byDirectory.set(link.directoryId,link);
  byName.set(link.nameId,link);
}

export function directoryFilingName(rowId:string):string|undefined{
  return byDirectory.get(rowId)?.nameId;
}

export function readDirectoryFilingTarget(hash:string,route:Route,record:FacilityEvidenceRecord,evidence:Evidence):LinkedFiling|undefined {
  if(route.page!=='organization'||route.jurisdiction!=='US'||route.q||route.record!==record.id||
     record.kind!=='facility'||record.fei!==evidence.fei)return;
  const [page,query,...extra]=hash.split('?');
  if(page!=='#/organization'||!query||extra.length)return;
  const fields=new URLSearchParams(query);
  const country=fields.getAll('country'), recordIds=fields.getAll('record'), nameIds=fields.getAll(fdaFilingNameParam);
  if(country.length!==1||country[0]!=='US'||recordIds.length!==1||recordIds[0]!==record.id||
     nameIds.length!==1||!validNumericId.test(nameIds[0])||
     [...fields.keys()].some(key=>key!=='country'&&key!=='record'&&key!==fdaFilingNameParam&&!directoryTableParam.test(key)))return;
  const link=byName.get(nameIds[0]), row=link&&directoryRows.get(link.directoryId);
  if(!link||!row||link.fei!==record.fei)return;
  return exactFiling(link,row,evidence);
}


type DirectoryReturnFocus={href:string;directoryId:string;ready:boolean;cancel:()=>void};
let directoryReturnFocus:DirectoryReturnFocus|undefined;
let directoryReadyListener:(()=>void)|undefined;

/** Arm only an ordinary click on the verified reverse link, not a copied URL
 * or a history entry. Observe this one native hash transition without changing it. */
export function prepareDirectoryReturnFocus(target:LinkedFiling){
  directoryReturnFocus?.cancel();
  const from=location.href, href=new URL(target.directoryHref,from).href;
  const controller=new AbortController();
  const intent:DirectoryReturnFocus={href,directoryId:target.directoryId,ready:false,cancel:()=>{
    controller.abort();
    if(directoryReturnFocus===intent)directoryReturnFocus=undefined;
  }};
  directoryReturnFocus=intent;
  window.addEventListener('hashchange',event=>{
    if(!event.isTrusted||event.oldURL!==from||event.newURL!==href||location.href!==href){
      intent.cancel();
      return;
    }
    intent.ready=true;
    directoryReadyListener?.();
    // A route that did not mount the directory during this transition
    // must not leave focus to be consumed by a later visit or Back.
    requestAnimationFrame(()=>intent.cancel());
  },{capture:true,signal:controller.signal});
  requestAnimationFrame(()=>{if(location.href!==href)intent.cancel();});
}

export function subscribeDirectoryReturnFocus(listener:()=>void):()=>void {
  directoryReadyListener=listener;
  return ()=>{if(directoryReadyListener===listener)directoryReadyListener=undefined;};
}

export function consumeDirectoryReturnFocus():string|undefined {
  const intent=directoryReturnFocus;
  if(!intent?.ready||intent.href!==location.href)return;
  intent.cancel();
  return intent.directoryId;
}
