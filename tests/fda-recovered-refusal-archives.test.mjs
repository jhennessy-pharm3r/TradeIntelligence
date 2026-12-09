import assert from 'node:assert/strict';
import {test} from 'node:test';
import a from '../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/receipt.json' with {type:'json'};
import i from '../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/independent-sql-proof.json' with {type:'json'};
import projection from '../lanes/g-fda-national-refusal-2014-2023-recovered-20261209/runtime.json' with {type:'json'};
import all from '../lanes/g-fda-full-refusal-archive-screen-20261209/runtime.json' with {type:'json'};
import release from '../public/data/release.json' with {type:'json'};
test('recovered archive data are separate, exact scope-supported, and add no export or canonical rows',()=>{
 assert.deepEqual(projection.periods.map(p=>[p.period,p.uniqueSourceLineKeys,p.unusableManufacturerFeis]),[['2014-2018',90182,76],['2019-2023',76819,3]]);
 assert.equal(a.canonicalClaimsAdded,0);
 assert.equal(i.nationalDistinctRows,167001);
 assert.equal(i.exactFeiHits,0);
 assert.ok(a.pins.every(p=>p.duplicateKeys===0&&p.sharedKeysAcrossTwoArchivedPeriods===0&&!p.cohortScreen.length));
 assert.equal(projection.binsMatching,360);
 assert.equal(projection.binsCompared,360);
 assert.deepEqual(i.earlierReportComparison.differingBins,[]);
 assert.equal(i.earlierReportComparison.earlierLegacyRows,8126);
 assert.equal(i.earlierReportComparison.nationalRowsForSameBins,8126);
});

test('six-file screen uses separate vintages and only two existing canonical controls',()=>{
 assert.equal(all.archiveVintages,6);
 assert.equal(all.distinctSourceLineKeys,565620);
 assert.deepEqual(all.coverageDates,['2002-01-01','2026-11-22']);
 assert.deepEqual(all.earlierPeriods.map(x=>x.uniqueSourceLineKeys),[91411,68110,129639]);
 assert.equal(all.existingControlKeys.length,2);
 for(const key of all.existingControlKeys)assert.equal(release.claims.filter(c=>c.id===key).length,1);
 assert.equal(release.claims.some(c=>c.id==='fda-refusal-line-97e0a37dc0228c58e97e'),false);
});
