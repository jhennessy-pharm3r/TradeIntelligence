import receipt from '../lanes/d-i-ca-catalogue-module/receipt.json' with {type:'json'};
import type {Claim,Route} from './model.ts';

const {publisher,row,capturedOnUtc,comparison:{upstream,admitted}}=receipt;
const {language,physicalPages,bibliographicTitleOnCover,editionKeyFromComparator,
  embeddedCreationDate,printedEditionDateVerified,bytes,sha256}=receipt.source;
const source={language,physicalPages,bibliographicTitleOnCover,editionKeyFromComparator,
  embeddedCreationDate,printedEditionDateVerified,bytes,sha256};

export function canadaCatalogueModule(route:Route,ref:string,visible:readonly Claim[]){
  if(route.page!=='products'||route.jurisdiction||route.record||
    route.q.trim()!==row.referenceAsPrinted||ref!==row.referenceAsPrinted||
    !admitted.priorClaimsForRef.every(id=>visible.some(c=>c.id===id&&
      c.catalogueScope&&c.originalId===ref&&c.relatedKey===ref&&c.jurisdiction===null)))return;
  return {publisher,row,source,capturedOnUtc,comparatorPages:upstream.comparatorEditionPageCount};
}
