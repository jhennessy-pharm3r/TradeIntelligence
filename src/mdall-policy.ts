import admission from '../lanes/d-j-ca-mdall-canonical/admission.json' with {type:'json'};

export const mdallPrefix='product-ca-mdall-';
export const mdallSourcePrefix='mdall-ca-';
export const mdallGrain='Health Canada MDALL licence–device pair';
export const mdallLicenceUrl=admission.licenceUrl;
export const mdallProjectionPin={path:'lanes/d-j-ca-mdall-canonical/admission.json',
  sha256:'0e7b51e88536e67a07c5560ea2205230e1ce2a89043158a1450434268e8bcc56'};
const base='39ee3b2ae843ffaaf7d41c0ffa2d3c4fc8b78aff';
export const mdallReceiptPins=[
  {commit:base,path:'lanes/d-j-ca-mdall/receipt.json',sha256:'33ce9582bd88929c5b970c7aecd752bc3c1b37142939e888f2789bf31a21000e'},
  {commit:base,path:'lanes/d-j-ca-mdall-other-equipment/receipt.json',sha256:'9a687e70139eae61b56b082dc9c8fa1926a5c42e247d2a88f76803dc4f740ee8'},
] as const;
export const mdallSources=admission.sources.map(source=>({...source,rights:'link-only' as const,accessMethod:'original-bytes' as const}));
type MdallAudit={url:string;sha256:string;retrievedAt:string;locator:string};
export type MdallScope={
  licenceNumber:number;deviceId:number;filedCompanyId:number;filedCompanyName:string;
  deviceAdded:string;deviceRemoved:string|null;parentFirstIssue:string;parentEnd:string|null;parentRefresh:string;parentAudit:MdallAudit;companyAudit:MdallAudit;
};
export const mdallClaimId=(licenceNumber:number,deviceId:number)=>mdallPrefix+licenceNumber+'-'+deviceId;
export const mdallPair=(licenceNumber:number,deviceId:number)=>licenceNumber+'/'+deviceId;
export const mdallClaims=admission.rows.map(({sourceId,locator,deviceLabel,companion,...mdallScope})=>({
  id:mdallClaimId(mdallScope.licenceNumber,mdallScope.deviceId),title:deviceLabel,topic:'products' as const,jurisdiction:'CA',
  date:mdallScope.deviceAdded,status:'documented' as const,grain:mdallGrain,
  finding:'Health Canada records this equipment under the exact parent licence and internal device ID. '+mdallScope.filedCompanyName+
    ' is the name attached by the separate MDALL company response to company ID '+mdallScope.filedCompanyId+', the ID filed on the parent licence.',
  limit:'A dated administrative record, not a finding of current authorization or sale, physical manufacture, affiliate ownership, UDI, REF, materials, shipments, or an exact cross-market model.',
  sourceId,locator,originalId:mdallPair(mdallScope.licenceNumber,mdallScope.deviceId),relatedKey:'',facilityClaimId:'',
  mdallScope,
}));
