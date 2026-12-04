import receipt from '../lanes/b-c-organization-identifier-cohort/receipt.json' with {type:'json'};

import indiaReceipt from '../lanes/c02-in-stago-lei/receipt.json' with {type:'json'};

const ch = receipt.observations.switzerland;
const br = receipt.observations.brazil;
const idDigits=(value:string)=>value.replace(/[.\/-]/g,'');
const fold=(value:string)=>value.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
const swiss={
  kind:'swiss' as const,
  id:`ch-zefix:ehraid:${ch.identifiers.EHRAID}`,
  leadId:ch.leadId,
  openLabel:`Open exact Zefix dossier ${ch.identifiers.EHRAID}`,
  facts:ch,
  sources:[receipt.originals['swiss-zefix.json'],receipt.originals['swiss-zefix-ids.json']],
  reuse:receipt.reuse.switzerland,
};
const gazettePins = {
  '27:53:2021-02-09:22.260.124/0002-20':receipt.originals['brazil-dodf-2021.html'],
  '75:54:2023-04-20:22.260.124/0001-49':receipt.originals['brazil-official-gazette.html'],
};
const brazil=br.flatMap(facts=>{
  const pin=`${facts.issue}:${facts.printedPage}:${facts.publicationDate}:${facts.cnpjAsPublished}`;
  const source=gazettePins[pin as keyof typeof gazettePins];
  return source?[{
    kind:'brazil' as const,
    id:`br-dodf:cnpj:${idDigits(facts.cnpjAsPublished)}`,
    leadId:facts.leadId,
    openLabel:`Open exact CNPJ ${facts.cnpjAsPublished}`,
    facts,
    source,
  }]:[];
});
const india={
  kind:'india' as const,
  id:`in-gleif:lei:${fold(indiaReceipt.identity.lei)}`,
  leadId:indiaReceipt.discoveryLeadOnly,
  openLabel:`Open exact GLEIF dossier ${indiaReceipt.identity.lei}`,
  facts:{
    nameAsPublished:indiaReceipt.identity.legalName,
    identifiers:{LEI:indiaReceipt.identity.lei,CIN:indiaReceipt.identity.cinAsRegisteredAndValidated},
    authorityCode:indiaReceipt.validationAuthority.code,
    authorityRegistry:indiaReceipt.validationAuthority.registry,
    authorityName:indiaReceipt.validationAuthority.registryAuthority,
    authorityVersion:indiaReceipt.validationAuthority.dictionaryVersion,
    corroboration:indiaReceipt.identity.corroborationAsReportedByGleif,
    clocks:indiaReceipt.clocks,
  },
  capture:indiaReceipt.capturedOnUtc,
  publisher:indiaReceipt.publisher,
  licence:indiaReceipt.licence,
  terms:indiaReceipt.terms,
};
const dossiers=[...brazil,swiss,india];
export type RegistryDossier=(typeof dossiers)[number];

export function registryDossiersFor(leadId:string){
  return dossiers.filter(row=>row.leadId===leadId);
}

export function registryDossierForExactQuery(q:string){
  const key=fold(q);
  return dossiers.find(row=>{
    if(key===row.id)return true;
    if(row.kind==='india'){
      // Only exact identifiers within this Organization dossier, never an alias or name join.
      const {LEI,CIN}=row.facts.identifiers;
      return [LEI,CIN,`lei ${LEI}`,`cin ${CIN}`].some(value=>key===fold(value));
    }
    if(key===fold(row.facts.nameAsPublished))return true;
    if(row.kind==='brazil'){
      const value=key.replace(/^cnpj[: ]+/, '');
      const id=row.facts.cnpjAsPublished;
      return value===id||value===idDigits(id);
    }
    if(key==='stago ch s.a.')return true; // Exact documented directory spelling.
    return Object.entries(row.facts.identifiers).some(([scheme,id])=>{
      const supported=id===ch.identifiers.UID?[id,'CHE-220.463.002']:[id];
      return supported.some(value=>key===fold(value)||key===fold(scheme)+' '+fold(value));
    });
  });
}

export function registryEvidenceNote(leadId:string){
  if(leadId==='STAGO-024')return 'Australia remains held. Applicable display rights for the lookup were not verified.';
  if(leadId==='STAGO-026')return 'Follow-up: two historical official notices with distinct establishment CNPJs.';
  if(leadId===india.leadId)return 'Follow-up: one exact GLEIF legal-unit record. The discovery location is not verified by this source.';
  if(leadId==='STAGO-037')return 'Follow-up: one exact Swiss legal-unit record with a registered domicile.';
  return undefined;
}
