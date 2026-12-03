import taverny from '../lanes/fr-taverny-inspection-reader/runtime.json' with {type:'json'};
import type {Route} from './model.ts';

type AdministrativeInspectionReport={
  reportDateAsPrinted:string;
  publisherReferenceAsPrinted:string;
  datePrefixOnAttachmentLabel:string;
  coverLocator:string;
  publisherIndexLocator:string;
  publicPostingDate:null;
};

export type AdministrativeVisits={
  firmAsDisplayed:string; municipality:string; jurisdiction:string;
  georisquesEstablishmentNumber:string; siretAsDisplayed:string; establishmentLocator:string; visitLocator:string;
  visitsAsListed:{visitDate:string;dateKind:string;report:AdministrativeInspectionReport}[];
  publisherRecordUpdateDate:string|null;
  reportSource:{authority:string;retrievedUtcDate:string};
  retrievedOnUtc:string;
  source:{publisher:string;url:string;licence:string;licenceUrl:string;originalDigests:{capture:string;digest:string}[]};
};

export function selectAdministrativeVisits(route:Route,source:AdministrativeVisits){
  if(route.page!=='organization'||route.record||route.jurisdiction!==source.jurisdiction)return;
  const key=route.q.trim();
  if(!key)return {mode:'entry' as const,target:{...route,q:source.siretAsDisplayed},source};
  if(key===source.siretAsDisplayed)return {mode:'inspection' as const,source};
}

export const tavernyAdministrativeVisits:AdministrativeVisits=taverny;
