import type {Claim,Source} from './model.ts';
import receipt from '../lanes/c-historical-refusal/historical-refusal-address-receipt.json' with {type:'json'};

const approvedObservation='fda-refusal-line-ca5a98fe036e92e7ea23';

export function historicalRefusalAddress(claim:Claim,source:Source){
  if(claim.id!==approvedObservation||claim.topic!=='trade'||claim.grain!=='FDA refusal line'||
     claim.jurisdiction!=='US'||claim.sourceId!==source.id||source.accessMethod!=='original-bytes')return;
  const matches=receipt.projection.observations.filter(x=>
    x.observation_id===claim.id&&x.evidence_grain==='FDA refusal line; manufacturer as reported'&&
    x.manufacturer_fei===claim.originalId&&x.manufacturer_name_as_reported===claim.title&&x.refusal_date===claim.date&&
    claim.locator===`${x.source_member}, data row ${x.data_record} (line ${x.csv_physical_line_at_record_end} at end of record)`);
  if(matches.length!==1)return;
  const row=matches[0];
  const sources=receipt.projection.sources.filter(s=>
    s.group===row.source_group&&s.member===row.source_member&&source.id==='fda-refusal-archive-'+s.group&&
    source.sha256===s.sha256&&(source.url===s.url||source.url===s.url.replace('/ImportRefusals/','/importrefusals/')));
  if(sources.length!==1||!row.address_line_1_as_reported||!row.locality_as_reported||!row.manufacturer_country_as_reported)return;

  return {
    fei:row.manufacturer_fei,refusalDate:row.refusal_date,locator:claim.locator,
    line1:row.address_line_1_as_reported,line2:row.address_line_2_as_reported,
    locality:row.locality_as_reported,province:row.province_as_reported,country:row.manufacturer_country_as_reported
  };
}
