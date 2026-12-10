import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const read=path=>JSON.parse(readFileSync(new URL('../lanes/'+path,import.meta.url)));
test('lot comparison projects the original jurisdictions, dates and aggregate without expanding scope',()=>{
 const s=read('j-i-staclot-protein-s-273074-20261210/receipt.json');
 const p=read('j-i-staclot-protein-s-273074-reader/runtime.json');
 for(const k of ['reference','unitedStates','manufacturerNotice','colombia']) assert.deepEqual(p[k],s[k]);
 assert.deepEqual(p.urls,{fda:s.sources['fda-detail.html'].url,denmark:s.sources['dk-web.html'].url,netherlands:s.sources['nl-web.html'].url,colombia:s.sources['colombia-web.html'].url,colombiaPdf:s.sources['colombia.pdf'].url});
 assert.deepEqual(p.manufacturerNotice.hosts.map(h=>h.country),['DK','NL']);
 assert.notEqual(p.unitedStates.recallDatabasePosted,p.unitedStates.enforcementReportDate);
 assert.equal(p.unitedStates.aggregateOnly,true);
 assert.equal(p.colombia.nationwideAbsenceEstablished,false);
 assert.equal(p.colombia.nonImportStatementPdfPage,2);
 assert.equal(s.limits.newCanonicalAdmissions,0);
 assert.equal(s.limits.shipmentRoutesOrOtherCountryDistributionInferred,false);
 assert.deepEqual(Object.keys(p).sort(),['colombia','manufacturerNotice','reference','unitedStates','urls']);
});
