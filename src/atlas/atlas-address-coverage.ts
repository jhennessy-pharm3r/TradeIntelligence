import type {AtlasRow} from './geographic-atlas-model.ts';

export const addressCoverageLabels={
  civic:'Civic point matched to this filed address',
  filed:'Filed address only; no civic point admitted in this release',
  unresolved:'No filed address admitted in this snapshot',
} as const;
type AddressCoverage=keyof typeof addressCoverageLabels;

/** Compare the two existing admissions, never labels, proximity, or organization names. */
export function classifyAtlasAddresses(filed:readonly AtlasRow[],mapped:readonly AtlasRow[]){
  const byId=new Map<string,AtlasRow|null>();
  for(const row of mapped)byId.set(row.id,byId.has(row.id)?null:row);
  const count={civic:0,filed:0,unresolved:0};
  const status=new Map<string,AddressCoverage>();
  for(const row of filed){
    const matched=byId.get(row.id);
    const kind=!row.country?'unresolved':
      matched?.country===row.country&&matched.point?.id===row.id?'civic':'filed';
    status.set(row.id,kind);
    count[kind]++;
  }
  return {count,status};
}
