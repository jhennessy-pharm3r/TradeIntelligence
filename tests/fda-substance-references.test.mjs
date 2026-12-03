import assert from 'node:assert/strict';
import test from 'node:test';
import receipt from '../lanes/e-fda-substance-reference-witnesses/receipt.json' with {type:'json'};
import {blankReferenceFilter,filterSubstanceReferences,projectSubstanceReferences,referenceExport,substanceReferences} from '../src/material-assessment/fda-substance-references.ts';
import {reagentRows} from '../src/material-assessment/fda-reagent-evidence.ts';
const filter=partial=>filterSubstanceReferences(substanceReferences,{...blankReferenceFilter,...partial});

test('exact public registry records are separate from historical product association and preserve CAS ambiguity',()=>{
 assert.equal(substanceReferences.length,8);
 assert.equal(new Set(substanceReferences.map(r=>r.unii)).size,8);
 assert.deepEqual(filter({cas:'9041-08-1'}).map(r=>r.unii),['ZZ45AB24CA','12M44VTJ7B','3S182ET3UA']);
 assert.deepEqual(filter({group:'plasma'}).map(r=>r.unii),['T74K1VTI2X','6D53G0FD0Z']);
 assert.ok(substanceReferences.every(r=>r.sourceUrl==='https://precision.fda.gov/uniisearch/srs/unii/'+r.unii&&r.productAssociation===null&&r.regulatoryAssessment==='not-assessed'&&r.sourceSha256===null&&!r.independentOriginalReplay));
 assert.ok(reagentRows.every(r=>r.cas===null&&r.unii===null));
 assert.equal(filter({cas:'unknown'}).length,2);
 assert.deepEqual(filter({query:'sodium heparin'}).map(r=>r.unii),['ZZ45AB24CA']);
 assert.deepEqual(filter({query:'T74K1VTI2X'}).map(r=>r.preferredName),['HUMAN PLASMA']);
});
test('identity and scope mutations fail closed; filtered exports do not propagate queries or assignments',()=>{
 for(const edit of [r=>r.references[0].unii='UNKNOWN123',r=>r.references[0].casMapping='private',
  r=>r.references[0].product='not-supported',r=>r.independentOriginalReplay=true,r=>r.references.pop()]){
  const candidate=structuredClone(receipt);edit(candidate);assert.deepEqual(projectSubstanceReferences(candidate),[]);
 }
 const selected=filter({cas:'9041-08-1',group:'lmwh'});
 const json=JSON.parse(referenceExport(selected,'json'));
 assert.equal(json.count,2);assert.ok(json.rows.every(r=>r.productAssociation===null&&r.casMapping==='9041-08-1'));
 assert.equal(JSON.parse(referenceExport([{...selected[0],productAssociation:'PRIVATE-SENTINEL'}],'json')).count,0);
 assert.equal(filter({query:'PRIVATE-SENTINEL'}).length,0);
 assert.doesNotMatch(referenceExport(selected,'csv'),/PRIVATE-SENTINEL/);
});
