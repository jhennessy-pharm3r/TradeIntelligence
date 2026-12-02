import roster from '../lanes/b-c-h-organization-eligibility/ledger.json' with {type:'json'};
import type {Route} from './model.ts';
import {registryDossierForExactQuery} from './organization-registry-dossiers.ts';

export type Candidate=(typeof roster.candidateDispositions)[number];
export type Observation=(typeof roster.observations)[number];
export type ProvenanceKey=keyof typeof roster.provenanceCatalog;
export const dispositions={
  supported_at_administrative_grain:'Supported at administrative grain',
  historical_or_context_only:'Historical or context only',
  held_or_unavailable:'Held or unavailable',
  not_admitted:'Not admitted',
} as const;
export type Disposition=keyof typeof dispositions;
export const rosterScope={
  rows:roster.coverage.rosterRows,countries:roster.coverage.rosterCountries,
  counts:roster.coverage.rosterDispositionCounts,
};
export const rosterProvenance=roster.provenanceCatalog;
const byObservation=new Map(roster.observations.map(o=>[o.observationId,o]));
const byCandidate=new Map(roster.candidateDispositions.map(o=>[o.candidateId.toUpperCase(),o]));
const links=(row:Candidate)=>[...(row.observationRefs??[]),...(row.administrativeContextRefs??[])];
const placed=new Set(roster.candidateDispositions.flatMap(links));

export const rosterObservation=(id:string)=>byObservation.get(id);
export const rosterCandidatesFor=(id:string)=>roster.candidateDispositions.filter(row=>links(row).includes(id));
export const unlinkedRosterObservations=roster.observations.filter(o=>!placed.has(o.observationId));

export function rosterMode(route:Route){
  if(route.page!=='organization'||route.record)return 'none';
  return route.jurisdiction?'entry':'roster';
}
export function rosterQuery(route:Route){
  if(rosterMode(route)!=='roster')return {candidates:[]};
  const q=route.q.trim().toLowerCase();
  const selected=byCandidate.get(q.toUpperCase());
  if(selected)return {selected,candidates:[]};
  if(q){
    const dossier=registryDossierForExactQuery(q);
    if(dossier)return {dossier,candidates:[]};
    const qualified=/^(siren|siret|fei) +([0-9]+)$/.exec(q);
    const namespace=qualified&&({'siren':'fr-sirene:siren','siret':'fr-sirene:siret','fei':'us-fda:fei'} as Record<string,string>)[qualified[1]];
    const exact=roster.observations.filter(o=>o.observationId.toLowerCase()===q||
      [o.recordKey,o.legalUnitKey].some(key=>key&&(qualified?
        key.namespace===namespace&&key.value===qualified[2]:key.value.toLowerCase()===q)));
    if(exact.length===1)return {observation:exact[0],candidates:[]};
    if(exact.length>1)return {keyMatches:exact,candidates:[]};
  }
  if(q==='stago brasil')return {selected:byCandidate.get('STAGO-026'),candidates:[]};
  const candidates=roster.candidateDispositions.filter(row=>!q||
    [row.candidateId,row.inventoryCountry,dispositions[row.disposition as Disposition],
     ...links(row).flatMap(id=>{const o=byObservation.get(id);return o?[o.nameAsFiled,o.recordKey.value]:[];})]
      .some(value=>value.toLowerCase().includes(q)));
  return {candidates};
}
