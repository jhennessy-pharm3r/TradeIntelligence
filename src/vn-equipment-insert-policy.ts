export const insertSource={
  id:'vn-indexed-equipment-insert-36680061',
  title:'Vietnam MOH-indexed Stago equipment product inserts',
  publisher:'Vietnam Ministry of Health medical device portal',
  url:'https://vimda.moh.gov.vn/documents/10182/36549104/upload_00035957_1667459934140.pdf?fileId=36680061&version=1.0',
  retrievedAt:'2026-12-01',sha256:null,rights:'link-only',accessMethod:'official-index',
} as const;
export const insertPrefix='product-vn-indexed-insert-';
export const insertRows=[
  {ref:'39430',designation:'STA Satellite Cuvettes',page:6,language:'English',
    component:'Plastic cuvette with a steel ball inside.',pack:'6 rolls per box; 220 cuvettes per roll.',visibleSignatureDate:'2022-11-02'},
  {ref:'00797',designation:'STA Mini Reducer',page:8,language:'English',
    component:'Single-use plastic cylinder.',pack:'100 pieces per box.',visibleSignatureDate:null},
  {ref:'00801',designation:'STA Maxi Reducer',page:10,language:'English',
    component:'Single-use plastic cylinder.',pack:'100 pieces per box.',visibleSignatureDate:null},
] as const;
export type InsertScope=(typeof insertRows)[number];
export function insertClaim(row:InsertScope){
  return {id:insertPrefix+row.ref,title:row.designation+' — indexed insert',topic:'products',jurisdiction:'VN',
    status:'documented',date:null,grain:'Indexed product insert',
    finding:'The indexed English insert describes the component and packaging for exact REF '+row.ref+'.',
    limit:'Vietnam identifies the filing source, not a place of manufacture or sale. This indexed insert is not a current declaration, UDI match, full material specification, approval, shipment, or assessment of regulatory obligations.',
    sourceId:insertSource.id,locator:'Indexed English PDF page '+row.page,originalId:'36680061',relatedKey:row.ref,
    facilityClaimId:'',insertScope:row} as const;
}
