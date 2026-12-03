import receipt from '../../lanes/e-fda-reagent-family-witnesses/receipt.json' with {type:'json'};
import {csvCell} from '../evidence-export.ts';

export const reagentEvidenceVersion='fda-reagent-family-evidence.v2';
// Independent allowlist: exact source bytes, historical roles and page locators only.
const policy={
  "schema": "fda-reagent-family-evidence.v2",
  "publisher": "U.S. Food and Drug Administration",
  "reviewedOn": "2026-12-03",
  "originalAcquisitionRun": "https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47175708161",
  "originalArtifactId": 15761810429,
  "originalArtifactZipSha256": "7a786c142d4c5422ad44e2906f7c2f3e4e24746f495e98813bb302b48677eaab",
  "originalAcquisitionHead": "a1e3d7af06212c13bddacda39489bc31b740f87b",
  "rights": "FDA-authored factual labels and source links only; no applicant text, full document or image copied",
  "policyUrl": "https://www.fda.gov/about-fda/about-website/website-policies#linking",
  "sources": [
    {
      "decision": "K111822",
      "decisionDate": "2011-10-26",
      "reviewUrl": "https://www.accessdata.fda.gov/cdrh_docs/reviews/K111822.pdf",
      "registerUrl": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K111822",
      "pages": 9,
      "reviewedPages": [
        1,
        2
      ],
      "originalSha256": "accf34f0ae74aeee6513f3cbd52435b72262f7092be907098884dffbf1bca44a",
      "originalBytes": 139114,
      "originalRetrievedAt": "2026-12-03T18:37:38.358670+00:00",
      "originalAnchorCheck": "passed",
      "independentReplay": true
    },
    {
      "decision": "K061805",
      "decisionDate": "2006-12-06",
      "reviewUrl": "https://www.accessdata.fda.gov/cdrh_docs/reviews/K061805.pdf",
      "registerUrl": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K061805",
      "pages": 5,
      "reviewedPages": [
        2
      ],
      "originalSha256": "666e30eed136a0eec78e8677b0866283c99a81deb8c9f21261ef842407c3d184",
      "originalBytes": 73526,
      "originalRetrievedAt": "2026-12-03T18:37:39.061074+00:00",
      "originalAnchorCheck": "passed",
      "independentReplay": true
    },
    {
      "decision": "K211485",
      "decisionDate": "2022-12-23",
      "reviewUrl": "https://www.accessdata.fda.gov/cdrh_docs/reviews/K211485.pdf",
      "registerUrl": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K211485",
      "pages": 13,
      "reviewedPages": [
        2
      ],
      "originalSha256": "d83ec3c3c2d574c925097563bf383e1e40314560126161f4af1d72edceffba53",
      "originalBytes": 423341,
      "originalRetrievedAt": "2026-12-03T18:37:39.491307+00:00",
      "originalAnchorCheck": "passed",
      "independentReplay": true
    }
  ],
  "observations": [
    {
      "id": "anti-xa-factor",
      "product": "STA Liquid Anti-Xa",
      "materialId": "bovine-factor-xa",
      "role": "component",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "anti-xa-substrate",
      "product": "STA Liquid Anti-Xa",
      "materialId": "chromogenic-substrate",
      "role": "component",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "anti-xa-ufh",
      "product": "STA Liquid Anti-Xa",
      "materialId": "ufh",
      "role": "analyte",
      "page": 1,
      "section": "H. Intended Use",
      "decision": "K111822"
    },
    {
      "id": "anti-xa-lmwh",
      "product": "STA Liquid Anti-Xa",
      "materialId": "lmwh",
      "role": "analyte",
      "page": 1,
      "section": "H. Intended Use",
      "decision": "K111822"
    },
    {
      "id": "multi-hep-plasma",
      "product": "STA Multi Hep Calibrator",
      "materialId": "human-plasma",
      "role": "component",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "multi-hep-ufh",
      "product": "STA Multi Hep Calibrator",
      "materialId": "ufh",
      "role": "component-subset",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "multi-hep-lmwh",
      "product": "STA Multi Hep Calibrator",
      "materialId": "lmwh",
      "role": "component-subset",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "quality-hnf-ufh",
      "product": "STA Quality HNF/UFH",
      "materialId": "ufh",
      "role": "component",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "quality-hbpm-lmwh",
      "product": "STA Quality HBPM/LMWH",
      "materialId": "lmwh",
      "role": "component",
      "page": 2,
      "section": "I. Device Description",
      "decision": "K111822"
    },
    {
      "id": "drvvt-venom",
      "product": "STA Staclot dRVV Screen and Confirm (combined historical description)",
      "materialId": "russell-viper-venom",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K061805"
    },
    {
      "id": "drvvt-phospholipids",
      "product": "STA Staclot dRVV Screen and Confirm (combined historical description)",
      "materialId": "phospholipids",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K061805"
    },
    {
      "id": "drvvt-calcium",
      "product": "STA Staclot dRVV Screen and Confirm (combined historical description)",
      "materialId": "calcium",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K061805"
    },
    {
      "id": "drvvt-inhibitor",
      "product": "STA Staclot dRVV Screen and Confirm (combined historical description)",
      "materialId": "heparin-inhibitor",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K061805"
    },
    {
      "id": "neoptimal-thromboplastin",
      "product": "STA NeoPTimal",
      "materialId": "rabbit-thromboplastin",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K211485"
    },
    {
      "id": "neoptimal-inhibitor",
      "product": "STA NeoPTimal",
      "materialId": "heparin-inhibitor",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K211485"
    },
    {
      "id": "neoptimal-calcium",
      "product": "STA NeoPTimal",
      "materialId": "calcium",
      "role": "component",
      "page": 2,
      "section": "Device Description",
      "decision": "K211485"
    },
    {
      "id": "neoptimal-sample",
      "product": "STA NeoPTimal",
      "materialId": "human-plasma",
      "role": "test-sample",
      "page": 2,
      "section": "III.B Indication(s) for Use",
      "decision": "K211485"
    }
  ]
} as const;
const materials={
  "bovine-factor-xa": {
    "name": "Bovine factor Xa",
    "alias": null,
    "biologicalOrigin": "Bovine"
  },
  "chromogenic-substrate": {
    "name": "Chromogenic substrate (identity unspecified)",
    "alias": null,
    "biologicalOrigin": null
  },
  "ufh": {
    "name": "Unfractionated heparin",
    "alias": "UFH",
    "biologicalOrigin": null
  },
  "lmwh": {
    "name": "Low molecular weight heparin",
    "alias": "LMWH",
    "biologicalOrigin": null
  },
  "human-plasma": {
    "name": "Human plasma",
    "alias": null,
    "biologicalOrigin": "Human"
  },
  "russell-viper-venom": {
    "name": "Russell's viper venom",
    "alias": null,
    "biologicalOrigin": "Russell's viper (as described; taxon unresolved)"
  },
  "phospholipids": {
    "name": "Phospholipids",
    "alias": null,
    "biologicalOrigin": null
  },
  "calcium": {
    "name": "Calcium (form not resolved)",
    "alias": null,
    "biologicalOrigin": null
  },
  "heparin-inhibitor": {
    "name": "Heparin inhibitor (identity not resolved)",
    "alias": null,
    "biologicalOrigin": null
  },
  "rabbit-thromboplastin": {
    "name": "Rabbit-derived thromboplastin",
    "alias": null,
    "biologicalOrigin": "Rabbit"
  }
} as const;
export const reagentRoles={
  'component':'Historical documented component',
  'component-subset':'Component in a subset of the historical kit',
  'analyte':'Measured analyte — not ingredient evidence',
  'test-sample':'Test sample — not ingredient evidence',
} as const;
export type ReagentRole=keyof typeof reagentRoles;
const evidenceLimit='Historical named product-family observation only. Exact REF/UDI, current composition, material grade, sourcing geography, supplier, trade, and regulatory applicability are not established.';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const same=(a:unknown,b:unknown):boolean=>{
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>same(x,b[i]));
  if(object(a)&&object(b))return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
  return a===b;
};

export function projectReagentEvidence(input:unknown){
  if(!same(input,policy))return [];
  return policy.observations.map(r=>{
    const material=materials[r.materialId];
    const source=policy.sources.find(s=>s.decision===r.decision)!;
    const roleLimit=r.role==='analyte'?' The measured substance is not established as a component of this assay.':
      r.role==='test-sample'?' Human plasma is the test sample, not a reagent ingredient.':
      r.role==='component-subset'?' Different calibrator members are described; one member contains no heparin. No all-member composition asserted.':'';
    const familyLimit=r.decision==='K061805'?' The FDA review describes Screen and Confirm together; no separate current-kit formulation inferred.':'';
    return {schema:reagentEvidenceVersion,id:r.id,product_family:r.product,material_id:r.materialId,
      material_name:material.name,alias:material.alias,association_role:r.role,biological_origin:material.biologicalOrigin,
      cas:null,unii:null,exact_ref:null,udi_di:null,material_grade:null,source_country:null,
      decision_id:source.decision,decision_date:source.decisionDate,document_date:null,effective_from:null,effective_through:null,
      source_publisher:policy.publisher,source_jurisdiction:'US',source_locator:'PDF page '+r.page+' · '+r.section,
      source_url:source.reviewUrl+'#page='+r.page,register_url:source.registerUrl,
      source_review_date:policy.reviewedOn,source_access:'official-pdf-bytes-and-page-anchors-verified',source_sha256:source.originalSha256,
      source_original_bytes:source.originalBytes,source_original_retrieved_at:source.originalRetrievedAt,
      source_acquisition_run:policy.originalAcquisitionRun,source_anchor_check:source.originalAnchorCheck,
      independent_original_replay:source.independentReplay,regulatory_assessment:'not-assessed',
      limit:evidenceLimit+roleLimit+familyLimit};
  });
}
export type ReagentEvidenceRow=ReturnType<typeof projectReagentEvidence>[number];
export const reagentRows=projectReagentEvidence(receipt);
export type ReagentFilter={product:string;material:string;role:string};
export const blankReagentFilter:ReagentFilter={product:'',material:'',role:''};
export function filterReagentEvidence(rows:readonly ReagentEvidenceRow[],filter:ReagentFilter){
  return rows.filter(r=>(!filter.product||r.product_family===filter.product)&&(!filter.material||r.material_id===filter.material)&&(!filter.role||r.association_role===filter.role));
}
const fields=['schema','id','product_family','material_id','material_name','alias','association_role','biological_origin',
  'cas','unii','exact_ref','udi_di','material_grade','source_country','decision_id','decision_date','document_date',
  'effective_from','effective_through','source_publisher','source_jurisdiction','source_locator','source_url',
  'register_url','source_review_date','source_access','source_sha256','source_original_bytes','source_original_retrieved_at',
  'source_acquisition_run','source_anchor_check','independent_original_replay','regulatory_assessment','limit'] as const;
export function reagentExport(rows:readonly ReagentEvidenceRow[],format:'csv'|'json'){
  const selected=reagentRows.filter(known=>rows.some(row=>same(known,row)));
  const projected=selected.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])));
  if(format==='json')return JSON.stringify({schema:reagentEvidenceVersion,scope:'Historical FDA page-reviewed named product-family observations; independently replayed publisher PDF bytes and page anchors; no current variant, legal or regulatory assessment',row_count:projected.length,rows:projected},null,2)+'\n';
  return '\ufeff'+[fields.map(csvCell).join(','),...selected.map(r=>fields.map(k=>csvCell(r[k]===null?null:String(r[k]))).join(','))].join('\r\n')+'\r\n';
}
