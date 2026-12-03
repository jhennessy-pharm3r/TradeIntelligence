import local from '../lanes/c-b-i-fr-sirene-reader/runtime.json' with {type:'json'};
import extra from './fr-sirene-seat-secondary.runtime.json' with {type:'json'};
import denominator from '../lanes/c02-fr-sirene-denominator/receipt.json' with {type:'json'};
import type {Route} from './model.ts';

export function frSireneEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction==='FR')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export type FrSireneCapture={queryKey:string;url:string;sourceLocator:string;sha256:string;
  indexedAuditPage?:string;bytes?:number;capturedOnUtc?:string};
type Row={siret:string;nic:string;siren:string;registryType:string;registryMunicipalityLabel:string;registryCreationDate:string;
  activityCode?:{naf2008:string;naf2025:string}};
type Snapshot={
  state:'A'|'F';closureDate:string|null;source:FrSireneCapture;
};
type Entry={row:Row;source:FrSireneCapture;snapshot:Snapshot};
const frRegisterTypes={registered_seat:'Registered seat',secondary_establishment:'Secondary establishment'} as const;
export const frRegisterTypeLabel=(key:string)=>Object.hasOwn(frRegisterTypes,key)?frRegisterTypes[key as keyof typeof frRegisterTypes]:'';
const {legalUnit,establishments,sources,naf2025EditionFrom}=local;
const {scope,capturedOnUtc,legalUnitSourceFields}=denominator;
const original=(key:string):FrSireneCapture|undefined=>{
  const candidates=denominator.originals.filter(s=>s.requestKey===key);
  if(candidates.length!==1)return;
  const s=candidates[0];
  return {queryKey:key,url:s.url,sourceLocator:s.recordLocator,sha256:s.sha256,bytes:s.bytes,capturedOnUtc};
};

function buildEntries(){
  if(denominator.schemaVersion!==2||legalUnitSourceFields.opposition_diffusion_commerciale!==true||
     denominator.establishmentUpdateTimestampFromMatchingRecords!==null||
     denominator.originals.length!==denominator.establishments.length+1)return;
  const existing=new Map<string,{row:Row;source:FrSireneCapture}>();
  for(const row of establishments){
    const captures=sources.captures.filter(s=>s.queryKey===row.siret);
    if(captures.length!==1||row.registryType!=='secondary_establishment'||existing.has(row.siret))return;
    existing.set(row.siret,{row,source:captures[0]});
  }
  for(const entry of extra){
    if(entry.row.siren!==legalUnit.siren||entry.row.legalNameAsFiled!==legalUnit.legalName||
       existing.has(entry.row.siret)||entry.row.siret!==entry.source.queryKey)return;
    existing.set(entry.row.siret,entry);
  }
  const unitSources=sources.captures.filter(s=>s.queryKey===legalUnit.siren);
  const denominatorSource=original(legalUnit.siren);
  if(unitSources.length!==1||!denominatorSource||scope.legalUnitSiren!==legalUnit.siren||scope.legalName!==legalUnit.legalName)return;
  // Taverny .00078 was previously reviewed by the distinct Géorisques visit reader,
  // not rendered as a Sirene card. Only the exact identifier is shared here.
  const priorKeys=new Set([...existing.keys(),'30515140900078']);
  const entries:Entry[]=[];
  const keys=new Set<string>();
  for(const record of denominator.establishments){
    const id=record.registrySiret;
    const anchor=existing.get(id);
    const type=record.roleAsReported==='registered-seat'?'registered_seat':
      record.roleAsReported==='secondary'?'secondary_establishment':'';
    const state=record.administrativeStateField;
    const source=original(id);
    if(!/^\d{14}$/.test(id)||!id.startsWith(legalUnit.siren)||keys.has(id)||!type||!source||
       (state!=='A'&&state!=='F')||(state==='F')!==Boolean(record.closureDateField)||
       record.coverageDisposition!==(priorKeys.has(id)?'prior-reviewed-key':'new-exact-key')||
       (anchor&&(anchor.row.registryType!==type||anchor.row.registryMunicipalityLabel!==record.registeredMunicipality||
         anchor.row.registryCreationDate!==record.creationDateField)))return;
    const row=anchor?.row??{siret:id,nic:id.slice(9),siren:legalUnit.siren,registryType:type,
      registryMunicipalityLabel:record.registeredMunicipality,registryCreationDate:record.creationDateField};
    keys.add(id);
    entries.push({row,source:anchor?.source??source,snapshot:{state,closureDate:record.closureDateField,source}});
  }
  const open=entries.filter(x=>x.snapshot.state==='A').length;
  const closed=entries.length-open;
  if(entries.length!==scope.asReportedTotalEstablishmentRecords||open!==scope.asReportedAdministrativelyOpenRecords||
     closed!==scope.reconciledAdministrativelyClosedRecords||priorKeys.size!==scope.existingExactKeys||
     entries.length-scope.existingExactKeys!==scope.newExactKeys||[...priorKeys].some(x=>!keys.has(x))||
     entries.filter(x=>x.row.registryType==='registered_seat').length!==1)return;
  return {entries,unitSource:unitSources[0],totals:{asOf:capturedOnUtc,total:entries.length,open,closed,
    source:denominatorSource,legalUnitSourceFields,apiAccessTerms:denominator.apiAccessTerms}};
}
const projection=buildEntries();

export function frSireneEvidence(route:Route){
  if(frSireneEvidenceMode(route)!=='support'||!projection)return;
  const q=route.q.trim().toLowerCase();
  const has=(values:readonly string[])=>values.some(v=>v.toLowerCase().includes(q));
  const commonMatch=!q||has([legalUnit.siren,legalUnit.legalName,legalUnit.legalFormCode,'SAS','Sirene']);
  const rows=projection.entries.filter(({row,snapshot})=>{
    if(/^\d{14}$/.test(q))return row.siret===q;
    const label=frRegisterTypeLabel(row.registryType);
    return row.siren===legalUnit.siren&&!!label&&(commonMatch||has([row.siret,row.nic,row.registryMunicipalityLabel,
      row.registryCreationDate,snapshot.closureDate??'',label,...(row.activityCode?[row.activityCode.naf2008,row.activityCode.naf2025]:[])]));
  });
  return {legalUnit,unitSource:projection.unitSource,rows,sources,naf2025EditionFrom,totals:projection.totals};
}
