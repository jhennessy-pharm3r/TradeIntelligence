import receipt from '../../lanes/e-fda-substance-reference-witnesses/receipt.json' with {type:'json'};
import {csvCell} from '../evidence-export.ts';

export const referenceVersion='fda-substance-reference-witnesses.v1';
export const referenceGroups={ufh:'Unfractionated heparin label',lmwh:'Low molecular weight heparin class',plasma:'Human plasma label'} as const;
const policy={
  "schema": "fda-substance-reference-witnesses.v1",
  "publisher": "U.S. Food and Drug Administration — Global Substance Registration System",
  "observedOn": "2026-12-03",
  "access": "official-public-reference-page-inspected",
  "originalSha256": null,
  "independentOriginalReplay": false,
  "policyUrl": "https://www.fda.gov/about-fda/about-website/website-policies",
  "references": [
    {
      "unii": "T2410KM04A",
      "preferredName": "HEPARIN",
      "casMapping": "9005-49-6",
      "aliases": [
        "Heparin [WHO-DD]"
      ],
      "group": "ufh",
      "relationship": "Related reference",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/T2410KM04A"
    },
    {
      "unii": "ZZ45AB24CA",
      "preferredName": "HEPARIN SODIUM",
      "casMapping": "9041-08-1",
      "aliases": [
        "SODIUM HEPARIN",
        "HEPARIN SODIUM UNFRACTIONATED"
      ],
      "group": "ufh",
      "relationship": "Distinct salt reference",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/ZZ45AB24CA"
    },
    {
      "unii": "M4F288ZCTR",
      "preferredName": "HEPARIN CALCIUM",
      "casMapping": "37270-89-6",
      "aliases": [
        "HEPARIN CALCIUM SALT [MI]"
      ],
      "group": "ufh",
      "relationship": "Distinct salt reference",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/M4F288ZCTR"
    },
    {
      "unii": "8NZ41MIK1O",
      "preferredName": "ENOXAPARIN SODIUM",
      "casMapping": "679809-58-6",
      "aliases": [
        "ENOXAPARIN SODIUM SALT"
      ],
      "group": "lmwh",
      "relationship": "Distinct class example",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/8NZ41MIK1O"
    },
    {
      "unii": "12M44VTJ7B",
      "preferredName": "DALTEPARIN SODIUM",
      "casMapping": "9041-08-1",
      "aliases": [
        "DALTEPARIN SODIUM [USAN]"
      ],
      "group": "lmwh",
      "relationship": "Distinct class example",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/12M44VTJ7B"
    },
    {
      "unii": "3S182ET3UA",
      "preferredName": "TINZAPARIN SODIUM",
      "casMapping": "9041-08-1",
      "aliases": [
        "TINZAPARIN NA"
      ],
      "group": "lmwh",
      "relationship": "Distinct class example",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/3S182ET3UA"
    },
    {
      "unii": "T74K1VTI2X",
      "preferredName": "HUMAN PLASMA",
      "casMapping": null,
      "aliases": [
        "BLOOD PLASMA"
      ],
      "group": "plasma",
      "relationship": "Reference-name match only",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/T74K1VTI2X"
    },
    {
      "unii": "6D53G0FD0Z",
      "preferredName": "PLASMA PROTEIN FRACTION (HUMAN)",
      "casMapping": null,
      "aliases": [
        "HUMAN PLASMA PROTEIN FRACTION"
      ],
      "group": "plasma",
      "relationship": "Distinct fraction reference",
      "sourceUrl": "https://precision.fda.gov/uniisearch/srs/unii/6D53G0FD0Z"
    }
  ]
} as const;
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const same=(a:unknown,b:unknown):boolean=>{
 if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((v,i)=>same(v,b[i]));
 if(object(a)&&object(b))return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
 return a===b;
};
export const referenceLimit='Selected registry references for identity disambiguation only, not a list of product ingredients. A registry name, alias, CAS mapping or UNII does not establish the exact substance, variant, source, grade or regulatory status of a historical Stago product.';
export function projectSubstanceReferences(input:unknown){
 if(!same(input,policy))return [];
 return policy.references.map(x=>({
  unii:x.unii,preferredName:x.preferredName,casMapping:x.casMapping,aliases:[...x.aliases],group:x.group,
  relationship:x.relationship,sourceUrl:x.sourceUrl,publisher:policy.publisher,observedOn:policy.observedOn,
  sourceAccess:policy.access,sourceSha256:null,independentOriginalReplay:false,productAssociation:null,
  regulatoryAssessment:'not-assessed',limit:referenceLimit
 }));
}
export const substanceReferences=projectSubstanceReferences(receipt);
export type SubstanceReference=ReturnType<typeof projectSubstanceReferences>[number];
export const blankReferenceFilter={group:'',cas:'',query:''};
export type ReferenceFilter=typeof blankReferenceFilter;
export function filterSubstanceReferences(rows:readonly SubstanceReference[],f:ReferenceFilter){
 const q=f.query.trim().toLowerCase();
 return rows.filter(r=>(!f.group||r.group===f.group)&&(!f.cas||(f.cas==='unknown'?r.casMapping===null:r.casMapping===f.cas))&&
 (!q||[r.unii,r.preferredName,r.casMapping??'',...r.aliases].some(v=>v.toLowerCase().includes(q))));
}
const fields=['unii','preferredName','casMapping','aliases','group','relationship','sourceUrl','publisher','observedOn','sourceAccess','sourceSha256','independentOriginalReplay','productAssociation','regulatoryAssessment','limit'] as const;
export function referenceExport(rows:readonly SubstanceReference[],format:'csv'|'json'){
 const selected=substanceReferences.filter(known=>rows.some(r=>same(r,known)));
 const projected=selected.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])));
 if(format==='json')return JSON.stringify({schema:referenceVersion,scope:referenceLimit,count:projected.length,rows:projected},null,2)+'\n';
 return '\ufeff'+[fields.map(csvCell).join(','),...selected.map(r=>fields.map(k=>csvCell(Array.isArray(r[k])?r[k].join('; '):r[k]===null?null:String(r[k]))).join(','))].join('\r\n')+'\r\n';
}
