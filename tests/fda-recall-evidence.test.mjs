import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {selectFacilityEvidence} from '../src/fda-facility-evidence.ts';
import {recallEvidenceForFacility} from '../src/fda-recall-evidence.ts';

const read=name=>JSON.parse(readFileSync(new URL('../lanes/c-g-fda-recall/'+name,import.meta.url)));
const facilityRows=selectFacilityEvidence({page:'organization',q:'',jurisdiction:'US',record:''});
const chosen=facilityRows.find(r=>r.fei==='2245451');

test('exact FEI and weekly registration record only; other addresses and unresolved rows do not inherit recall evidence',()=>{
  assert.deepEqual(facilityRows.filter(recallEvidenceForFacility).map(r=>r.fei),['2245451']);
  for(const change of [{id:'fda-facility-3014240198'},{fei:'3004737529'},{registration:'3004737529'},
    {locator:'Registration.txt, record 72 (header included)'},{kind:'unresolved'}]){
    assert.equal(recallEvidenceForFacility({...chosen,...change}),undefined);
  }
});

test('runtime is exactly the approved source projection; records and source event IDs are distinct',()=>{
  const {projection}=read('recall-receipt.json');
  assert.deepEqual(read('recall-runtime.json'),{
    source:{url:projection.official_api.url,sha256:projection.official_api.sha256,vintage:projection.official_api.last_updated},
    cohort:{fei:projection.cohort.recalling_firm_fei,from:projection.cohort.firm_initiated_from,through:projection.cohort.firm_initiated_through},
    records:projection.rows.map(r=>({fei:r.firm_fei_number,recallingFirm:r.recalling_firm,recallNumber:r.product_res_number,
      eventId:r.res_event_number,initiated:r.event_date_initiated,posted:r.event_date_posted,cfresId:r.cfres_id,resultIndex:r.api_result_index}))
  });
  const detail=recallEvidenceForFacility(chosen);
  assert.equal(detail.records.length,7);
  assert.deepEqual(detail.groups.map(g=>[g.id,g.records.length]),[['96937',1],['97287',4],['97596',1],['98163',1]]);
  const crossYear=detail.groups[3].records[0];
  assert.equal(crossYear.initiated,'2025-12-15');
  assert.equal(crossYear.posted,'2026-01-14');
  assert.equal(crossYear.locator,'results[6] (zero-based)');
  assert.match(crossYear.officialUrl,/res\.cfm\?id=217753$/);
});
