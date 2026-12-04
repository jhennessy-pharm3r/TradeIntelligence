import {PageHeading} from './ApplicationShell';

export type RetiredScope='market'|'tariff'|'national';
export function isRetiredMarketRoute(hash:string){
  return /^#\/market(?:[/?]|$)/.test(hash);
}
/** Old unrelated views fail closed. Incoming filters are neither used nor echoed. */
export function retiredScope(hash:string):RetiredScope|null{
  if(isRetiredMarketRoute(hash))return 'market';
  if(/^#\/(?:tariffs|tariff-reference)(?:[/?]|$)/.test(hash))return 'tariff';
  const [path,query]=hash.split('?',2);
  if(/^#\/(?:overview|organization|trade)$/.test(path)&&new URLSearchParams(query).getAll('at-atlas-layer').includes('national-context'))return 'national';
  return null;
}
export function retiredTitle(scope:RetiredScope){
  return scope==='market'?'Market view retired':scope==='tariff'?'Tariff reference retired':'National trade context retired';
}
export function RetiredMarketView({scope='market'}:{scope?:RetiredScope}){
  const topic=scope==='market'?'General market intelligence and the unrelated product directory':scope==='tariff'?'Unrestricted tariff catalogues and standalone historical schedules':'National commodity statistics';
  return <PageHeading kicker="DIAGNOSTICA STAGO · PUBLIC INTELLIGENCE" title={retiredTitle(scope)}
    description={topic+' are not part of the Stago client edition. No records, filters or exports are available for this retired view. Open a Stago workspace to start a new, explicitly scoped investigation.'}>
    <a className="atlas-view-link" href="#/overview">Open Stago overview</a>
    <a className="atlas-view-link" href="#/products">Explore Stago products</a>
    <a className="atlas-view-link" href="#/trade">Review Stago trade</a>
  </PageHeading>;
}
