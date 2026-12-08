import {hashRouteCarryParams} from './stago-history/params.ts';

export const canadaImporterParams={view:'at-ca-cid-report',year:'at-ca-cid-year'} as const;
export function isCanadaImporterParam(key:string){
  return key===canadaImporterParams.view||key===canadaImporterParams.year;
}
export function canadaImporterRouteScope(hash:string){
  return new URLSearchParams([...hashRouteCarryParams(hash)].filter(([key])=>isCanadaImporterParam(key)));
}
