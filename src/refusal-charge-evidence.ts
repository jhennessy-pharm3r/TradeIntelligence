import type {Claim,Source} from './model.ts';
import receipt from '../lanes/g/charge-reference-receipt.json' with {type:'json'};

const refusalMemberByArchiveGroup:Readonly<Record<string,string>>={
  '2011-2013':'REFUSAL_ENTRY_2011_2013.csv',
  '2024-present':'REFUSAL_ENTRY_2024-Oct2026.csv'
};

function exactlyOne<T>(rows:T[]):T|undefined {
  return rows.length===1?rows[0]:undefined;
}

export function refusalChargeEvidence(claim:Claim,source:Source) {
  if (claim.topic!=='trade'||claim.grain!=='FDA refusal line'||claim.jurisdiction!=='US'||
      claim.sourceId!==source.id||source.accessMethod!=='original-bytes') return;
  const observation=exactlyOne(receipt.verified_observations.filter(row=>row.trade_observation_id===claim.id));
  if (!observation||claim.originalId!==observation.manufacturer_fei||claim.date!==observation.refusal_date) return;
  if (claim.locator!==`${observation.official_member}, data row ${observation.data_record} (line ${observation.csv_physical_line} at end of record)`) return;
  const archive=exactlyOne(receipt.original_archives.filter(row=>
    refusalMemberByArchiveGroup[row.archive_group]===observation.official_member&&
    source.id==='fda-refusal-archive-'+row.archive_group&&source.sha256===row.archive_sha256&&
    (source.url===row.url||source.url===row.url.replace('/ImportRefusals/','/importrefusals/'))));
  if (!archive||receipt.numeric_key!=='ASC_ID') return;
  const ids=observation.reported_asc_ids;
  if (ids.length===0||new Set(ids).size!==ids.length||ids.some(id=>!(/^[1-9][0-9]*$/.test(id)))) return;
  const mappings=ids.flatMap(id=>{
    const row=exactlyOne(receipt.verified_reference_mappings.filter(entry=>entry.asc_id===id));
    return row?[{id:row.asc_id,code:row.source_code,section:row.reference_section}]:[];
  });
  if (mappings.length!==ids.length) return;
  const [year,month,day]=archive.dictionary_zip_member_timestamp_local_unzoned;
  const memberDate=[year,month,day].map(n=>String(n).padStart(2,'0')).join('-');
  return {
    refusalDate:observation.refusal_date, memberDate, member:archive.dictionary_member,
    archiveUrl:archive.url, mappings
  };
}
