import type {Claim,Source} from './model.ts';
import permitted from '../lanes/c-historical-refusal/refusal-address-runtime.json' with {type:'json'};

const approvedObservation='fda-refusal-line-ca5a98fe036e92e7ea23';

export function historicalRefusalAddress(claim:Claim,source:Source){
  const row=permitted.observation;
  const archive=permitted.source;
  if(claim.id!==approvedObservation||claim.id!==row.id||claim.topic!=='trade'||claim.grain!=='FDA refusal line'||
     claim.jurisdiction!=='US'||claim.sourceId!==source.id||source.accessMethod!=='original-bytes')return;
  if(claim.originalId!==row.fei||claim.title!==row.name||claim.date!==row.date||
     claim.locator!==`${archive.member}, data row ${row.dataRecord} (line ${row.physicalLine} at end of record)`)return;
  if(archive.group!=='2024-present'||source.id!=='fda-refusal-archive-'+archive.group||source.sha256!==archive.sha256||
     (source.url!==archive.url&&source.url!==archive.url.replace('/ImportRefusals/','/importrefusals/'))||
     !row.line1||!row.locality||!row.country)return;
  return {
    fei:row.fei,refusalDate:row.date,locator:claim.locator,
    line1:row.line1,line2:row.line2,locality:row.locality,province:row.province,country:row.country
  };
}
