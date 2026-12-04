import {PageHeading} from './ApplicationShell';

/** All old Market views (including filtered and nested links) are retired.
 * No incoming company, product or market filters are applied or echoed. */
export function isRetiredMarketRoute(hash:string){
  return /^#\/market(?:[/?]|$)/.test(hash);
}
export function RetiredMarketView(){
  return <PageHeading kicker="DIAGNOSTICA STAGO · PUBLIC INTELLIGENCE" title="Market view retired"
    description="General market intelligence and the unrelated product directory are not part of the Stago client edition. No records, filters or exports are available for this retired view. Open a Stago workspace to start a new, explicitly scoped investigation.">
    <a className="atlas-view-link" href="#/overview">Open Stago overview</a>
    <a className="atlas-view-link" href="#/products">Explore Stago products</a>
    <a className="atlas-view-link" href="#/trade">Review Stago trade</a>
  </PageHeading>;
}
