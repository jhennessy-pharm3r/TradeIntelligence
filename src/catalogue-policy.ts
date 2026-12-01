export const catalogueEditions = {
  na:{edition:'2025',language:'English',publicationRegion:'North America',sourceMarket:'North America',refs:['00760','00797','00801']},
  en:{edition:'2022',language:'English',publicationRegion:null,sourceMarket:null,refs:['00760','00797','00801','58832','58833']},
  br:{edition:'2024',language:'Portuguese',publicationRegion:'Brazil',sourceMarket:'BR',refs:['00760','00797','00801','58832','58833']}
} as const;
export const catalogueDesignations = {
  '00760':'STA-Micro Reducer','00797':'STA-Mini Reducer','00801':'STA-Maxi Reducer','58832':'TA-8V','58833':'TA-4V'
} as const;
export type CatalogueScope = {edition:string;language:string;publicationRegion:string|null;designation:string;pdfPages:number[]};
export const catalogueLabel = (scope:CatalogueScope) =>
  scope.edition+' · '+scope.language+' · '+(scope.publicationRegion??'No region specified');
