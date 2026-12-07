import {evidenceRecordDate,type EvidenceRepositoryReceipt} from './analytics/evidence-repository-scope.ts';
import {routeHref,selectClaims,type Claim,type Release,type Route,type Source,type Topic} from './model.ts';

export const EVIDENCE_EXPORT_FIELDS=[
  'release_id','claim_id','topic','reported_grain','jurisdiction',
  'documented_date','date_precision','date_basis','source_locator',
  'source_id','source_publisher','source_access_method','source_url','evidence_route'
] as const;

export type EvidenceExportRow={
  release_id:string; claim_id:string; topic:Topic; reported_grain:string; jurisdiction:string|null;
  documented_date:string|null; date_precision:'year'|'month'|'day'|null;
  date_basis:'record-date'|'corporate-documented-date'|null; source_locator:string;
  source_id:string; source_publisher:string; source_access_method:Source['accessMethod']; source_url:string;
  evidence_route:string;
};

// Call only on the validated release in app state. Use the same selection and release order as the visible findings.
export function evidenceExportRows(release:Release,route:Route,selected?:readonly Claim[]):EvidenceExportRow[]{
  if(route.page!=='evidence')return [];
  const sources=new Map(release.sources.map(source=>[source.id,source]));
  return (selected??selectClaims(release,route)).map(claim=>{
    const source=sources.get(claim.sourceId);
    if(!source)throw Error('Evidence record has no validated source');
    const documentedDate=evidenceRecordDate(claim);
    const precision=documentedDate===null?null:documentedDate.length===4?'year':documentedDate.length===7?'month':'day';
    return {
      release_id:release.releaseId,claim_id:claim.id,topic:claim.topic,reported_grain:claim.grain,
      jurisdiction:claim.jurisdiction,documented_date:documentedDate,date_precision:precision,
      date_basis:claim.date!==null?'record-date':documentedDate!==null?'corporate-documented-date':null,
      source_locator:claim.locator,source_id:source.id,source_publisher:source.publisher,
      source_access_method:source.accessMethod,source_url:source.url,
      // The route identifies the row without carrying a potentially private search string into an exported file.
      evidence_route:routeHref({page:'evidence',q:'',jurisdiction:claim.jurisdiction??'',record:claim.id})
    };
  });
}

export function csvCell(value:string|null){
  const raw=value??'';
  // Spreadsheet engines may ignore leading whitespace and format/control marks before formula characters.
  const protectedCell=/^[\p{White_Space}\p{Cc}\p{Cf}]*[=+\-@＝＋－＠]/u.test(raw)||/^[\t\r\n]/.test(raw)?"'"+raw:raw;
  return '"'+protectedCell.replaceAll('"','""')+'"';
}

export function evidenceExportCsv(rows:readonly EvidenceExportRow[]){
  const header=EVIDENCE_EXPORT_FIELDS.map(csvCell).join(',');
  return '\ufeff'+[header,...rows.map(row=>EVIDENCE_EXPORT_FIELDS.map(field=>csvCell(row[field])).join(','))].join('\r\n')+'\r\n';
}

export function evidenceExportJson(releaseId:string,rows:readonly EvidenceExportRow[],repositoryFilters?:EvidenceRepositoryReceipt){
  const selected=rows.map(row=>Object.fromEntries(EVIDENCE_EXPORT_FIELDS.map(field=>[field,row[field]])));
  return JSON.stringify({schema_version:'1',release_id:releaseId,row_count:selected.length,...(repositoryFilters?{repository_filters:repositoryFilters}:{}),rows:selected},null,2)+'\n';
}
