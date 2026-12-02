import {routeHref,selectClaims,type Claim,type Release,type Route} from './model.ts';
import {insertClaim,insertRows,insertSource} from './vn-equipment-insert-policy.ts';
import type {AnalyticalColumn,AnalyticalFacet,AnalyticalRow} from './analytics/analytical-table.ts';

export const materialTableId='hardware-materials';
export const materialColumns:readonly AnalyticalColumn[]=[
  {key:'product',label:'Accessory as named',primary:true},
  {key:'ref',label:'Exact REF'},
  {key:'material',label:'Material'},
  {key:'component',label:'Part described'},
  {key:'locator',label:'Original locator'},
  {key:'document_date',label:'Verified issue/revision date',defaultVisible:false},
  {key:'source_class',label:'Source access',defaultVisible:false},
  {key:'grade',label:'Material grade',defaultVisible:false},
];
export const materialFacets:readonly AnalyticalFacet[]=[{key:'material',label:'Material'},{key:'ref',label:'Exact REF'}];

type MaterialFact={material:'Plastic'|'Steel';component:string};
const facts={
  '39430':[{material:'Plastic',component:'Cuvette'},{material:'Steel',component:'Ball inside cuvette'}],
  '00797':[{material:'Plastic',component:'Cylinder'}],
  '00801':[{material:'Plastic',component:'Cylinder'}],
} as const satisfies Record<(typeof insertRows)[number]['ref'],readonly MaterialFact[]>;

const exactInsert=(claim:Claim)=>{
  const row=insertRows.find(r=>r.ref===claim.relatedKey);
  if(!row)return;
  const expected=insertClaim(row);
  return claim.id===expected.id&&claim.topic===expected.topic&&claim.grain===expected.grain
    &&claim.sourceId===expected.sourceId&&claim.jurisdiction===expected.jurisdiction
    &&claim.locator===expected.locator&&claim.originalId===expected.originalId&&claim.date===null
    &&claim.insertScope&&Object.entries(row).every(([k,v])=>claim.insertScope?.[k as keyof typeof row]===v)?row:undefined;
};

export function materialEvidence(release:Release,route:Route):AnalyticalRow[]{
  if(route.page!=='products'||route.record||route.jurisdiction&&route.jurisdiction!=='VN')return [];
  const source=release.sources.find(s=>s.id===insertSource.id);
  if(!source||!Object.entries(insertSource).every(([key,value])=>source[key as keyof typeof source]===value))return [];
  return selectClaims(release,route).flatMap(claim=>{
    const row=exactInsert(claim);
    if(!row)return [];
    return facts[row.ref].map(({material,component})=>({
      id:row.ref+'-'+material.toLowerCase(),
      cells:{product:row.designation,ref:row.ref,material,component,locator:claim.locator,
        document_date:null,source_class:'Official index only',grade:null},
      detail:{href:routeHref({...route,record:claim.id}),label:'Read '+material.toLowerCase()+' evidence for REF '+row.ref,
        openerKey:'hardware-materials:'+claim.id+':'+material},
    }));
  });
}

export function materialRegisterHrefForRef(ref:string){
  if(!Object.hasOwn(facts,ref))return;
  const p=new URLSearchParams({country:'VN',['at-'+materialTableId+'-f-ref']:JSON.stringify(ref)});
  return '#/products?'+p;
}

export function materialRegisterHref(claim:Claim){
  const row=exactInsert(claim);
  return row&&materialRegisterHrefForRef(row.ref);
}
