import receipt from '../../lanes/e-fda-reagent-family-witnesses/receipt.json' with {type:'json'};
import {csvCell} from '../evidence-export.ts';

export const reagentEvidenceVersion='fda-reagent-family-evidence.v1';
const sourcePolicy={
  "publisher": "U.S. Food and Drug Administration",
  "decision": "K111822",
  "decisionDate": "2011-10-26",
  "reviewedOn": "2026-12-03",
  "reviewUrl": "https://www.accessdata.fda.gov/cdrh_docs/reviews/K111822.pdf",
  "registerUrl": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K111822",
  "pages": 9,
  "reviewedPages": [
    1,
    2
  ],
  "access": "official-pdf-bytes-and-page-anchors-verified",
  "originalSha256": "accf34f0ae74aeee6513f3cbd52435b72262f7092be907098884dffbf1bca44a",
  "independentReplay": false,
  "rights": "FDA-authored factual summary; link-only; no applicant attachment or source text copied",
  "policyUrl": "https://www.fda.gov/about-fda/about-website/website-policies",
  "originalBytes": 139114,
  "originalRetrievedAt": "2026-12-03T14:09:32.563246+00:00",
  "originalAcquisitionRun": "https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47123440725",
  "originalAcquisitionHead": "4de4612bca96514f8c199e8eedb425c476e3581c",
  "originalArtifactId": 15731219229,
  "originalArtifactZipSha256": "7caf90c1845d8765e76795bc217afaf3d74197ccc5689b8ec1119553b570496c",
  "originalAnchorCheck": "passed"
} as const;
const rowPolicy=[
  [
    "anti-xa-factor",
    "STA Liquid Anti-Xa",
    "bovine-factor-xa",
    "component",
    2,
    "I. Device Description"
  ],
  [
    "anti-xa-substrate",
    "STA Liquid Anti-Xa",
    "chromogenic-substrate",
    "component",
    2,
    "I. Device Description"
  ],
  [
    "anti-xa-ufh",
    "STA Liquid Anti-Xa",
    "ufh",
    "analyte",
    1,
    "H. Intended Use"
  ],
  [
    "anti-xa-lmwh",
    "STA Liquid Anti-Xa",
    "lmwh",
    "analyte",
    1,
    "H. Intended Use"
  ],
  [
    "multi-hep-plasma",
    "STA Multi Hep Calibrator",
    "human-plasma",
    "component",
    2,
    "I. Device Description"
  ],
  [
    "multi-hep-ufh",
    "STA Multi Hep Calibrator",
    "ufh",
    "component-subset",
    2,
    "I. Device Description"
  ],
  [
    "multi-hep-lmwh",
    "STA Multi Hep Calibrator",
    "lmwh",
    "component-subset",
    2,
    "I. Device Description"
  ],
  [
    "quality-hnf-ufh",
    "STA Quality HNF/UFH",
    "ufh",
    "component",
    2,
    "I. Device Description"
  ],
  [
    "quality-hbpm-lmwh",
    "STA Quality HBPM/LMWH",
    "lmwh",
    "component",
    2,
    "I. Device Description"
  ]
] as const;
const materials={
  'bovine-factor-xa':{name:'Bovine factor Xa',alias:null,biologicalOrigin:'Bovine'},
  'chromogenic-substrate':{name:'Chromogenic substrate (identity unspecified)',alias:null,biologicalOrigin:null},
  'ufh':{name:'Unfractionated heparin',alias:'UFH',biologicalOrigin:null},
  'lmwh':{name:'Low molecular weight heparin',alias:'LMWH',biologicalOrigin:null},
  'human-plasma':{name:'Human plasma',alias:null,biologicalOrigin:'Human'},
} as const;
export const reagentRoles={
  'component':'Historical documented component',
  'component-subset':'Component in a subset of the historical kit',
  'analyte':'Measured analyte — not ingredient evidence',
} as const;
export type ReagentRole=keyof typeof reagentRoles;
type ReagentMaterial=keyof typeof materials;
const evidenceLimit='Historical named product-family observation only. Exact REF/UDI, current composition, material grade, sourcing geography, supplier, trade, and regulatory applicability are not established.';
type RawRow={id:string;product:string;materialId:ReagentMaterial;role:ReagentRole;page:number;section:string};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const same=(a:unknown,b:unknown):boolean=>{
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((x,i)=>same(x,b[i]));
  if(object(a)&&object(b))return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
  return a===b;
};
const expected:RawRow[]=rowPolicy.map(([id,product,materialId,role,page,section])=>({id,product,materialId,role,page,section}));
const policy={schema:reagentEvidenceVersion,source:sourcePolicy,observations:expected};

/** Fail closed: this is a reviewed fixed source-page cohort, not an automated ingredient classifier. */
export function projectReagentEvidence(input:unknown){
  if(!same(input,policy))return [];
  return expected.map(r=>{
    const material=materials[r.materialId];
    return {schema:reagentEvidenceVersion,id:r.id,product_family:r.product,material_id:r.materialId,
      material_name:material.name,alias:material.alias,association_role:r.role,biological_origin:material.biologicalOrigin,
      cas:null,unii:null,exact_ref:null,udi_di:null,material_grade:null,source_country:null,
      decision_id:sourcePolicy.decision,decision_date:sourcePolicy.decisionDate,
      document_date:null,effective_from:null,effective_through:null,
      source_publisher:sourcePolicy.publisher,source_jurisdiction:'US',source_locator:'PDF page '+r.page+' · '+r.section,
      source_url:sourcePolicy.reviewUrl+'#page='+r.page,register_url:sourcePolicy.registerUrl,
      source_review_date:sourcePolicy.reviewedOn,source_access:sourcePolicy.access,source_sha256:sourcePolicy.originalSha256,
      source_original_bytes:sourcePolicy.originalBytes,source_original_retrieved_at:sourcePolicy.originalRetrievedAt,
      source_acquisition_run:sourcePolicy.originalAcquisitionRun,source_anchor_check:sourcePolicy.originalAnchorCheck,
      independent_original_replay:false,regulatory_assessment:'not-assessed',
      limit:evidenceLimit+(r.role==='analyte'?' The measured substance is not established as a component of this assay.':
      r.role==='component-subset'?' The report describes different calibrator members; no all-member composition is asserted.':'')};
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
  'register_url','source_review_date','source_access','source_sha256','source_original_bytes','source_original_retrieved_at','source_acquisition_run','source_anchor_check','independent_original_replay','regulatory_assessment','limit'] as const;
export function reagentExport(rows:readonly ReagentEvidenceRow[],format:'csv'|'json'){
  // Re-select only exact admitted rows, never mutable caller strings or filter input.
  const selected=reagentRows.filter(known=>rows.some(row=>same(known,row)));
  const projected=selected.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])));
  if(format==='json')return JSON.stringify({schema:reagentEvidenceVersion,scope:'Historical FDA page-reviewed named product-family observations; publisher PDF bytes and page anchors checked; independent semantic/reuse review outstanding; no regulatory assessment',row_count:projected.length,rows:projected},null,2)+'\n';
  return '\ufeff'+[fields.map(csvCell).join(','),...selected.map(r=>fields.map(k=>csvCell(r[k]===null?null:String(r[k]))).join(','))].join('\r\n')+'\r\n';
}
