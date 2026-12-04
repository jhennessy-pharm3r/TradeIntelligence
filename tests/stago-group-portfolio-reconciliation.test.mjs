import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAnalystCsv,reconcileGroup} from '../scripts/reconcile-stago-group-portfolio.mjs';
const fixture={
  "index": {
    "direct_510k": [
      {
        "k_number": "K000001"
      }
    ],
    "registered_products": [
      {
        "k_number": " k000001 ",
        "pma_number": "",
        "proprietary_name": "A®"
      },
      {
        "k_number": "K000002",
        "proprietary_name": "B (00001)"
      }
    ]
  },
  "udi": {
    "records": [
      {
        "brand_name": "A",
        "catalog_number": "00001",
        "premarket_submissions": [
          {
            "submission_number": "K000001"
          },
          {
            "submission_number": "K000001"
          }
        ]
      }
    ]
  },
  "catalogue": {
    "products": [
      {
        "reference_number": "00001",
        "product_name": "A"
      }
    ]
  },
  "history": {
    "records": []
  },
  "facilities": {
    "facilities": []
  },
  "corporate": {
    "events": []
  }
};
test('exact application edges retain source grain and exclude private identifiers',()=>{
  const x=reconcileGroup(fixture,[{key:'K000003',label:'',applicant:'External'}]);
  assert.equal(x.summary.public.applicationUnion,2);
  assert.equal(x.summary.public.udiRowsWithApplication,1);
  assert.equal(x.summary.analyst.analystOnly,1);
  assert.equal(x.publicGraph.applicationEdges[0].udiOrdinals.length,1);
  assert.equal(x.publicGraph.udiCandidates[0].literalRefCandidates.length,1);
  assert.equal(x.publicGraph.listingCandidates[0].udiNameCandidates.length,1);
  assert.equal(x.publicGraph.listingCandidates[1].embeddedRefCandidates.length,1);
  assert.ok(!JSON.stringify(x.publicGraph).includes('K000003'));
  assert.ok(x.publicGraph.applicationEdges.every(a=>!Object.hasOwn(a,'analystOrdinals')));
});
test('CSV quoting, BOM, blank label and invalid input',()=>{
  const h='Company Name,Device Name (Product Code),APPLICANT,KNUMBER,510(k) (Knumbers)\n';
  const rows=parseAnalystCsv('\uFEFF'+h+'STAGO,,"Example, Inc.",K000001,1\n');
  assert.equal(rows[0].applicant,'Example, Inc.');
  assert.equal(rows[0].label,'');
  assert.throws(()=>parseAnalystCsv(h+'STAGO,A,"unterminated,K000001,1'));
});
