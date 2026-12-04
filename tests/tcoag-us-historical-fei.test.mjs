import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import {rosterQuery,rosterScope} from '../src/organization-candidate-roster.ts';
import {historicalFdaFirmEvidenceFor} from '../src/historical-fda-firm-evidence.ts';

const path='../lanes/c02-us-tcoag-historical-fei/receipt.json';
const bytes=readFileSync(new URL(path,import.meta.url));
const source=JSON.parse(bytes);
const runtime=JSON.parse(readFileSync(new URL('../src/tcoag-us-historical-fei.runtime.json',import.meta.url)));
const all={page:'organization',q:'',record:'',jurisdiction:''};
const row=rosterQuery({...all,q:'STAGO-041'}).selected;

test('exact payload is the minimal administrative projection of the independently reviewed source',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),'a041fe9373574873f9f234ffe2b78a6fc779de8ea4440193fe66fd3ae4389bd8');
  const f=source.projection.historicalReportedRecallingFirmRecord;
  assert.deepEqual(runtime,{candidateId:source.projection.earlierDiscoveryBoundary.rosterOnlyLead,
    asReportedFirm:f.recalling_firm,fei:f.firm_fei_number,cdrhRecordId:f.cfres_id,
    firmInitiatedOn:f.event_date_initiated,fdaPostedOn:f.event_date_posted,apiVintage:source.apiLastUpdated});
  assert.deepEqual(historicalFdaFirmEvidenceFor(row),runtime);
});

test('frozen roster remains held, with separate exact administrative evidence only',()=>{
  assert.equal(row.disposition,'held_or_unavailable');
  assert.equal(row.basis,'historical_recall_lead_not_replayed');
  assert.equal(rosterScope.rows,41);
  assert.equal(rosterScope.counts.held_or_unavailable,6);
  for(const change of [{candidateId:'STAGO-040'},{candidateId:'STAGO-004'},{disposition:'historical_or_context_only'},
    {basis:'fda_snapshot_no_f_record'},{inventoryEvidenceClass:'official_site'}]){
    assert.equal(historicalFdaFirmEvidenceFor({...row,...change}),undefined);
  }
  for(const opt of [{q:'3005261996'},{q:'fda fei 3005261996'},{q:'Tcoag Us, Incorporated'},{q:'STAGO-04'},
    {q:'STAGO-041',jurisdiction:'US'},{q:'STAGO-041',page:'trade'},{q:'STAGO-041',record:'fda-facility-3004737529'}]){
    assert.equal(historicalFdaFirmEvidenceFor(rosterQuery({...all,...opt}).selected),undefined);
  }
});
