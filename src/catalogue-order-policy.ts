import receipt from '../lanes/d-catalogue-order/receipt.json' with {type:'json'};

export const orderCataloguePrefix='product-catalogue-order-';
export const orderCatalogueSource2024={
  id:receipt.docs['2024'].id,title:receipt.docs['2024'].title,publisher:'Stago',
  url:receipt.docs['2024'].url,retrievedAt:'2026-12-01',sha256:receipt.docs['2024'].sha256,
  rights:'link-only',accessMethod:'original-bytes',
} as const;
export const orderCatalogueSource2025=receipt.docs['2025'];
export const orderCatalogueClaims=receipt.records.filter(r=>r.pdfPages.length).map(row=>{
  const doc=receipt.docs[row.edition as keyof typeof receipt.docs];
  return {
    id:orderCataloguePrefix+row.edition+'-'+row.ref,title:row.designation,topic:'products',jurisdiction:null,date:null,
    status:'documented',grain:'Catalogue observation',
    finding:row.designation+' appears as catalogue reference '+row.ref+' in the selected order or accessory table.',
    limit:'The printed reference is not a UDI or an exact join to a regulatory record. This entry does not establish formulation, current product availability, local authorization, or a shipment.',
    sourceId:doc.id,locator:'PDF page(s) '+row.pdfPages.join(', '),originalId:row.ref,relatedKey:row.ref,facilityClaimId:'',
    catalogueScope:{edition:row.edition,language:doc.language,publicationRegion:doc.publicationRegion,
      designation:row.designation,pdfPages:row.pdfPages},
  } as const;
});
