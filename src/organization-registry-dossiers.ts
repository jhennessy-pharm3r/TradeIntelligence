import receipt from '../lanes/b-c-organization-identifier-cohort/receipt.json' with {type:'json'};

const ch = receipt.observations.switzerland;
const br = receipt.observations.brazil;
const idDigits=(value:string)=>value.replace(/[.\/-]/g,'');
const fold=(value:string)=>value.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ');
const swiss={
  kind:'swiss' as const,
  id:`ch-zefix:ehraid:${ch.identifiers.EHRAID}`,
  leadId:ch.leadId,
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
    facts,
    source,
  }]:[];
});
const dossiers=[...brazil,swiss];
export type RegistryDossier=(typeof dossiers)[number];

export function registryDossiersFor(leadId:string){
  return dossiers.filter(row=>row.leadId===leadId);
}

export function registryDossierForExactQuery(q:string){
  const key=fold(q);
  return dossiers.find(row=>{
    if(key===row.id||key===fold(row.facts.nameAsPublished))return true;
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
  if(leadId==='STAGO-037')return 'Follow-up: one exact Swiss legal-unit record with a registered domicile.';
  return undefined;
}
