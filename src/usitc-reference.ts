export const referenceHashPath='#/tariff-reference';
export const referencePin={
  compressedBytes:37460, jsonBytes:620639,
  sha256:'1193fc082e3c95c9234836da1227a9b869bda4113009d7cef70f1af3338e8f1c',
  jsonSha256:'e348e007ac2c1688026298244a84aa68a637918b6238e878b361c264f28a1757',
} as const;
export const columns={general:'General',special:'Special',other:'Column 2'} as const;
type Column=keyof typeof columns;
type Cells=Record<Column,string|null>;
type StructuredRow={htsus:string;row_index:number;own_columns:Cells;raw_own_columns:Cells};
export type ReferenceRow={
  htsus:string;digits:string;heading:string;hts8:string;
  description_excerpt:string;unit_excerpt:string;
  pdf_statistical_row:{htsus:string;source_id:string;page:number;row_y:number};
  pdf_parent_rate_row:{htsus:string;source_id:string;page:number;published_columns:Cells;
    cell_locator:{anchor_y:number;rate_region_y_end:number;column_bounds:Record<Column,[number,number]>}};
  structured_child_row:StructuredRow;
  structured_parent_row:StructuredRow|null;
  structured_comparison_columns:Record<Column,{text:string|null;source_code:string;row_index:number;origin:'child'|'parent'|'blank'}>;
  print_annotations?:{
    column:Column;pdf_note_marker:string;pdf_note_page:number;printed_pdf_endnote_text:string;
    structured_endnote_text:string;structured_source_code:string;structured_row_index:number;
  }[];
};
export type ReferenceEdition={id:string;title:string;source_interval_start:string;source_interval_end:string|null;
  structured_source:{url:string;sha256:string;source_rows:number};rows:ReferenceRow[]};
type ChapterDocument={id:string;edition:string;chapter:string;page_scope:number[];sha256:string;url:string};
export type UsitcReference={schema_version:'0.2';scope:{headings:string[];reference_only:true;limitations:string};
  editions:ReferenceEdition[];documents:ChapterDocument[];
  product_classification:null;origin_eligibility:null;duty_payable:null;shipment_facts:null};
export type ReferenceRoute={edition:string;code:string;returnHref:string};
const ensure=(p:boolean,message:string)=>{if(!p)throw Error(message);};
const editionIds=['2025HTSRev32','2026HTSRev3','2026HTSRev4','2026HTSRev20','2026HTSRev23'];
export const isReferenceRoute=(hash:string)=>hash.split('?',1)[0]===referenceHashPath;
export function normalizeCode(input:string){
  const code=input.trim();
  return /^(?:\d{10}|\d{4}\.\d{2}\.\d{2}\.\d{2})$/.test(code)?code.replaceAll('.',''):null;
}
export function parseReferenceRoute(hash:string):ReferenceRoute{
  const p=new URLSearchParams(hash.split('?').slice(1).join('?'));
  return {edition:(p.get('edition')??'').slice(0,32),code:(p.get('code')??'').slice(0,32),
    returnHref:(p.get('from')??'').slice(0,1100)};
}
export function referenceHref({edition,code,returnHref}:ReferenceRoute){
  const p=new URLSearchParams();
  if(edition)p.set('edition',edition);
  if(code)p.set('code',code);
  if(returnHref)p.set('from',returnHref);
  return referenceHashPath+(p.size?'?'+p:'');
}
export function selectReference(db:UsitcReference,edition:string,code:string){
  const exact=normalizeCode(code);
  return exact?db.editions.find(e=>e.id===edition)?.rows.find(r=>r.digits===exact):undefined;
}
export function chapterLink(document:ChapterDocument,page:number){
  return document.url+'#page='+page;
}
async function sha256(bytes:Uint8Array<ArrayBuffer>){
  return Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256',bytes)))
    .map(b=>b.toString(16).padStart(2,'0')).join('');
}
export async function loadUsitcReference(inline:string):Promise<UsitcReference>{
  const match=/^data:[^;,]+;base64,([A-Za-z0-9+/=]+)$/.exec(inline);
  if(!match||match[1].length!==4*Math.ceil(referencePin.compressedBytes/3))throw Error('Unsupported reference encoding');
  const packed=Uint8Array.from(atob(match[1]),c=>c.charCodeAt(0));
  ensure(packed.length===referencePin.compressedBytes&&await sha256(packed)===referencePin.sha256,'Unverified reference bytes');
  const reader=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  const raw=new Uint8Array(referencePin.jsonBytes);
  let offset=0;
  try {
    for(;;){
      const r=await reader.read();
      if(r.done)break;
      ensure(offset+r.value.length<=raw.length,'Reference exceeds reviewed size');
      raw.set(r.value,offset);
      offset+=r.value.length;
    }
  } finally {await reader.cancel();reader.releaseLock();}
  ensure(offset===referencePin.jsonBytes&&await sha256(raw)===referencePin.jsonSha256,'Unverified reference content');
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) as UsitcReference;
  ensure(data.schema_version==='0.2'&&data.scope.reference_only&&data.scope.headings.join(',')==='3822,9018,9027'&&
    data.editions.map(e=>e.id).join(',')===editionIds.join(',')&&data.editions.every(e=>e.rows.length===94)&&
    data.documents.length===10&&data.product_classification===null&&data.origin_eligibility===null&&
    data.duty_payable===null&&data.shipment_facts===null,'Unsupported reference scope');
  return data;
}
