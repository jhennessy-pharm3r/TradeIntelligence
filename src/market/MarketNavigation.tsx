import {PageHeading,WorkspaceNavigation} from '../ApplicationShell';
import {marketHref,type MarketFilter} from './market-model';

type MarketView=MarketFilter['view'];
export const marketViews:readonly {id:MarketView;label:string;title:string;description:string}[]=[
  {id:'overview',label:'Overview',title:'Import exposure intelligence',description:'Explore reported manufacturers, FDA product codes, origins and regulatory actions across the selected pharmaceutical-related source cohort.'},
  {id:'companies',label:'Manufacturers',title:'Reported manufacturers',description:'Explore reported manufacturer FEIs and contributing FDA product-line observations. An FEI is not a verified corporate parent or operating site.'},
  {id:'products',label:'FDA product codes',title:'FDA product codes',description:'Explore FDA commodity-code descriptions and contributing observations, not exact commercial products or tariff classifications.'},
  {id:'records',label:'Line explorer',title:'FDA line explorer',description:'Investigate grouped source observations across manufacturers, origins, commodity codes, dispositions and archive weeks.'},
  {id:'atlas',label:'Geographic atlas',title:'Market geographic atlas',description:'Explore reported origin geography and filter the selected market cohort. Observations are not shipment routes or trade values.'},
  {id:'registry',label:'NDC directory',title:'NDC product directory',description:'Search labeler, product, ingredient and application reference records separately from FDA import observations.'},
  {id:'sources',label:'Source coverage',title:'Market source coverage',description:'Review selected source archive scope, provenance and available observations independently of company evidence.'},
];
export const marketViewInfo=(view:MarketView)=>marketViews.find(x=>x.id===view)??marketViews[0];
export function MarketWorkspaceHeading({filter}:{filter:MarketFilter}){
  const info=marketViewInfo(filter.view);
  return <>
    <PageHeading kicker={filter.view==='registry'?'GLOBAL MARKET INTELLIGENCE · PHARMACEUTICAL REGISTRY':'GLOBAL MARKET INTELLIGENCE · UNITED STATES'} title={info.title} description={info.description}>
      <a className="market-button" href="#/overview">Stago enterprise intelligence ↗</a>
    </PageHeading>
    <WorkspaceNavigation label="Market workspaces" active={filter.view} links={marketViews.map(v=>({id:v.id,label:v.label,href:marketHref({...filter,view:v.id})}))}/>
  </>;
}
