import local from '../lanes/c-b-i-fr-sirene-reader/runtime.json' with {type:'json'};
import extra from './fr-sirene-seat-secondary.runtime.json' with {type:'json'};
import denominator from '../lanes/c02-fr-sirene-denominator/receipt.json' with {type:'json'};
import biocytex from './fr-sirene-biocytex.runtime.json' with {type:'json'};
import agrobio from './fr-sirene-agrobio.runtime.json' with {type:'json'};
import biocare from './fr-sirene-biocare.runtime.json' with {type:'json'};
import hgd from './fr-sirene-hgd.runtime.json' with {type:'json'};
import admin from './fr-sirene-administrative.runtime.json' with {type:'json'};
import type {Route} from './model.ts';

export function frSireneEvidenceMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  if(route.jurisdiction==='FR')return 'support';
  return route.jurisdiction===''?'entry':'none';
}

export type FrSireneCapture={queryKey:string;url?:string;sourceLocator:string;sha256:string;
  indexedAuditPage?:string;bytes?:number;capturedOnUtc?:string};
type Row={siret:string;nic:string;siren:string;registryType:string;registryMunicipalityLabel:string;registryCreationDate:string;
  activityCode?:{naf2008:string;naf2025:string}};
type Snapshot={
  state:'A'|'F';closureDate:string|null;source:FrSireneCapture;
};
type Entry={row:Row;source:FrSireneCapture;snapshot:Snapshot};
const frRegisterTypes={registered_seat:'Registered seat',secondary_establishment:'Secondary establishment',non_seat:'Non-seat establishment'} as const;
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

type ExactRegistryClocks={date_mise_a_jour:string;date_mise_a_jour_insee:string;date_mise_a_jour_rne:string};
type ExactRegistryPacket={
  schemaVersion:number;capturedOnUtc:string;dataset:string;apiAccessTerms:string;licenceUrl?:string;
  establishmentUpdateTimestampFromMatchingRecords:null;
  legalUnit:{siren:string;name:string;registryEstablishments:number;administrativelyOpen:number;administrativelyClosed:number;
    opposition_diffusion_commerciale:boolean;updateFieldsAsSupplied:ExactRegistryClocks};
  establishments:readonly {siret:string;registryRole:string;registryCreationDate:string;administrativeState:string;registryClosureDate:string|null}[];
  originals:readonly {requestKey:string;locator:string;sha256:string;bytes:number}[];
};
type RegistryReader = {
  scope: 'full-search'|'exact-keys';
  independentlyVerifiedRegistryOnly?:true;
  legalUnit:{siren:string;legalName:string;legalFormCode?:string;activityCode?:{naf2008:string;naf2025:string}};
  unitSource:FrSireneCapture;
  rows:Entry[];
  sources:{source:string;publisher:string;registryProducer:string;sireneDataLicence:string;sireneDataset:string;
    sireneLicenceUrl?:string;nafEditionReference?:string;downloadStartedUtc?:readonly string[]};
  naf2025EditionFrom?:string;
  totals:{asOf:string;total:number;open:number;closed:number;source:FrSireneCapture;apiAccessTerms:string;
    legalUnitSourceFields:ExactRegistryClocks&{opposition_diffusion_commerciale:boolean}};
};

function buildExactCohort(packet:ExactRegistryPacket,identity:{siren:string;name:string;seat:string;sirets:readonly string[]}){
  const {legalUnit:unit,establishments:records,originals,capturedOnUtc:asOf}=packet;
  if(packet.schemaVersion!==1||packet.establishmentUpdateTimestampFromMatchingRecords!==null||
     (packet.licenceUrl!==undefined&&packet.licenceUrl!=='https://www.data.gouv.fr/pages/legal/licences/etalab-2-0')||
     unit.siren!==identity.siren||unit.name!==identity.name||typeof unit.opposition_diffusion_commerciale!=='boolean'||
     originals.length!==records.length+1||records.length!==identity.sirets.length)return;
  const pin=(key:string):FrSireneCapture|undefined=>{
    const candidates=originals.filter(s=>s.requestKey===key);
    if(candidates.length!==1)return;
    const original=candidates[0];
    // Keep the registry evidence readable here; do not link to raw multi-field responses.
    return {queryKey:key,sourceLocator:original.locator,sha256:original.sha256,bytes:original.bytes,capturedOnUtc:asOf};
  };
  const unitSource=pin(unit.siren);
  if(!unitSource)return;
  const rows:Entry[]=[];
  const keys=new Set<string>();
  for(const record of records){
    const {siret:id,administrativeState:state,registryCreationDate,registryClosureDate:closureDate}=record;
    const registryType=record.registryRole==='seat'?'registered_seat':
      record.registryRole==='secondary'?'secondary_establishment':
      record.registryRole==='non-seat'?'non_seat':'';
    const source=pin(id);
    if(!/^\d{14}$/.test(id)||!id.startsWith(unit.siren)||!identity.sirets.includes(id)||keys.has(id)||!registryType||!source||
       (state!=='A'&&state!=='F')||(state==='F')!==Boolean(closureDate)||
       (registryType==='registered_seat')!==(id===identity.seat))return;
    keys.add(id);
    rows.push({row:{siret:id,nic:id.slice(9),siren:unit.siren,registryType,registryCreationDate,registryMunicipalityLabel:''},
      source,snapshot:{state,closureDate,source}});
  }
  const total=rows.length;
  const open=rows.filter(x=>x.snapshot.state==='A').length;
  const closed=total-open;
  if(total!==unit.registryEstablishments||open!==unit.administrativelyOpen||closed!==unit.administrativelyClosed||
     rows.filter(x=>x.row.registryType==='registered_seat').length!==1)return;
  const view:RegistryReader={
    scope:'exact-keys',legalUnit:{siren:unit.siren,legalName:unit.name},unitSource,rows,
    sources:{source:'Recherche d’entreprises API',registryProducer:'Insee',publisher:'DINUM',
      sireneDataLicence:'Licence Ouverte 2.0',sireneDataset:packet.dataset,
      ...(packet.licenceUrl?{sireneLicenceUrl:packet.licenceUrl}:{})},
    totals:{asOf,total,open,closed,source:unitSource,apiAccessTerms:packet.apiAccessTerms,
      legalUnitSourceFields:{...unit.updateFieldsAsSupplied,opposition_diffusion_commerciale:unit.opposition_diffusion_commerciale}},
  };
  return view;
}

const exactCohorts=[
  buildExactCohort(biocytex,{siren:'347897985',name:'BIOCYTEX',seat:'34789798500045',
    sirets:['34789798500029','34789798500037','34789798500045']}),
  buildExactCohort(agrobio,{siren:'304578438',name:'AGRO BIO',seat:'30457843800026',
    sirets:['30457843800018','30457843800026']}),
  buildExactCohort(biocare,{siren:'841025711',name:'STAGO BIOCARE',seat:'84102571100018',
    sirets:['84102571100018']}),
  buildExactCohort(hgd,{siren:'808514277',name:'HOLDING GROUPE DIAGNOSTIC',seat:'80851427700017',
    sirets:['80851427700017']}),
].filter((x):x is RegistryReader=>!!x);
const independentCohorts=[
  buildExactCohort(admin[0],{siren:'503645665',name:'DIAGDEV',seat:'50364566500020',
    sirets:['50364566500012','50364566500020']}),
  buildExactCohort(admin[1],{siren:'844852087',name:'STAGO HEALTHCARE',seat:'84485208700015',
    sirets:['84485208700015']}),
].filter((x):x is RegistryReader=>!!x).map(view=>({...view,independentlyVerifiedRegistryOnly:true as const}));
export const frSireneIndependentRegistryUnits=independentCohorts.map(({legalUnit})=>legalUnit);
export const frSireneAdditionalLegalUnits=exactCohorts.map(({legalUnit})=>legalUnit);

export function frSireneReaderEvidence(route:Route):RegistryReader|undefined{
  if(frSireneEvidenceMode(route)!=='support')return;
  const key=route.q.trim().toLowerCase();
  for(const view of independentCohorts){
    // Separate registry evidence, not an organization roster or site lookup.
    if(key===view.legalUnit.siren)return view;
    if(/^\d{14}$/.test(key)){
      const rows=view.rows.filter(x=>x.row.siret===key);
      if(rows.length===1)return {...view,rows};
    }
  }
  for(const view of exactCohorts){
    if(key===view.legalUnit.siren||key===view.legalUnit.legalName.toLowerCase())return view;
    if(/^\d{14}$/.test(key)&&key.startsWith(view.legalUnit.siren)){
      // Unknown keys cannot fall through to another unit or display matched facts.
      return {...view,rows:view.rows.filter(x=>x.row.siret===key)};
    }
  }
  const main=frSireneEvidence(route);
  return main&&{...main,scope:'full-search'};
}
