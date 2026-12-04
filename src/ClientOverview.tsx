import {useMemo,type ReactNode} from 'react';
import {type Release,type Route,routeHref} from './model';
import {buildProduct360} from './product-360';
import {networkScope,readNetworkFilters} from './product-network';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {evidenceJurisdictionOptions} from './evidence-jurisdiction-options';
import {ProductNetwork} from './ProductNetwork';
import {globalNetworkEntryHref} from './global-network-route';
import {selectListingDirectory} from './stago-listing-directory';
import {footprint} from './stago-corporate-footprint';
import {reagentRows} from './material-assessment/fda-reagent-evidence';
import {materialEvidence} from './material-evidence';
import {history,summarizeHistory} from './stago-history/model';
import {dashboardRouteHref} from './dashboard-route';
import {writeAtlasWorkspace} from './atlas/atlas-location';

const allProducts:Route={page:'products',q:'',jurisdiction:'',record:''};
const historicalTotal=summarizeHistory(history.rows).total;
const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('en-US');
export function ClientOverview({release,route,geography,atlas,coverage}:{release:Release;route:Route;geography:string;atlas?:ReactNode;coverage:ReactNode}){
  const hash=useAnalyticalHash();
  const graph=useMemo(()=>buildProduct360(release),[release]);
  const filters=useMemo(()=>{
    const options=evidenceJurisdictionOptions(release.claims.map(c=>c.jurisdiction),'overview','');
    return readNetworkFilters(hash,[...options.published,...options.supporting]);
  },[release,hash]);
  const scope=useMemo(()=>filters?networkScope(graph,filters):null,[graph,filters]);
  const listings=useMemo(()=>filters?selectListingDirectory({...allProducts,...filters}):null,[filters]);
  const hardware=useMemo(()=>materialEvidence(release,allProducts),[release]);
  const filtered=!!(route.q||route.jurisdiction)||!filters;
  const networkHref=globalNetworkEntryHref(hash);
  const productHref=filters?routeHref({...allProducts,...filters}):undefined;
  const metrics=[
    {label:'FDA application references',value:scope?scope.nodes.filter(n=>n.kind==='application').length:null,note:'Decision references in the connected evidence view',href:filters?networkHref:undefined},
    {label:'FDA listing combinations',value:listings?.length??null,note:listings===null?'Outside this source scope or invalid filters':'Reported listing combinations, not unique products',href:listings===null?undefined:productHref},
    {label:'Device identifiers (UDI)',value:scope?scope.nodes.filter(n=>n.kind==='device-id').length:null,note:'Device identities in the connected evidence view',href:filters?networkHref:undefined},
    {label:'Material observations',value:reagentRows.length+hardware.length,note:reagentRows.length+' historical + '+hardware.length+' indexed observations; '+(filtered?'all-source context':'not unique materials'),href:'#/regulation'},
    {label:'Reported directory addresses',value:footprint.addresses.length,note:filtered?'All-source directory context, not operating sites':'Directory records, not verified operating sites',href:'#/organization'},
    {label:'FDA archive occurrences',value:historicalTotal,note:filtered?'All-source archive context, not shipments':'Reviewed FEI-selected archive lines, not shipments',href:'#/trade'},
  ];
  const materialGroups=Array.from(new Map(reagentRows.filter(r=>r.association_role==='component'||r.association_role==='component-subset').map(r=>[r.material_id,r.material_name])));
  return <section className="client-overview" aria-label="Stago group intelligence">
    <div className="client-overview-title"><div><h2>Stago group intelligence</h2><p>One connected view of products, materials, geography and regulatory exposure.</p></div><span>Evidence through {release.asOf}</span></div>
    <div className="client-kpis" role="group" aria-label="Portfolio and regulatory evidence measures">
      {metrics.map(m=>{
        const body=<><span>{m.label}</span><strong>{fmt(m.value)}</strong><small>{m.note}</small></>;
        return m.href?<a key={m.label} className="client-kpi" href={m.href}>{body}</a>:<div key={m.label} className="client-kpi">{body}</div>;
      })}
    </div>
    <section className="client-investigate"><div><h3>Investigate regulatory exposure</h3><p>Start with a product, company or material and follow its documented connections.</p></div><a className="client-action" href="#/regulation">Assess materials</a>
      <div className="client-path" aria-label="Investigation workflow">{['Companies','Products & applications','Ingredients & materials','Geography & trade','Regulatory exposure'].map((label,i)=><span key={label}>{i>0&&<i aria-hidden="true">→</i>}{label}</span>)}</div></section>
    <div className="client-paired">
      <div className="client-graph"><div className="client-card-header"><div><h3>Global relationship network</h3><p>Choose a node to inspect connected records.</p></div><a href={networkHref}>Expand network</a></div>
        <ProductNetwork release={release} route={route} compact/>
      </div>
      <div className="client-atlas"><div className="client-card-header"><div><h3>Global geographic intelligence</h3><p>Explore reported locations and geographic evidence.</p></div><a href={writeAtlasWorkspace(dashboardRouteHref({...route,page:'overview',record:''},geography),{workspace:true})}>Expand atlas</a></div>{atlas}</div>
    </div>
    <div className="client-paired client-lower">
      <section className="client-materials"><div className="client-card-header"><div><h3>Priority material investigations</h3><p>Historical component evidence · applicability not assessed</p></div><a href="#/material-assessment">View evidence</a></div>
        <p className="client-cohort-note">Independent historical cohort; company search and source jurisdiction do not filter it.</p>
        <div className="client-material-table"><table><thead><tr><th scope="col">Material</th><th scope="col">Named product family</th><th scope="col">Evidence</th></tr></thead><tbody>
          {materialGroups.slice(0,6).map(([id,name])=>{
            const rows=reagentRows.filter(r=>r.material_id===id&&(r.association_role==='component'||r.association_role==='component-subset'));
            return <tr key={id}><th scope="row"><a href="#/material-assessment">{name}</a></th><td>{Array.from(new Set(rows.map(r=>r.product_family))).join('; ')}</td><td>{rows.length} historical {rows.length===1?'observation':'observations'}</td></tr>;
          })}
        </tbody></table></div>
        <div className="client-card-footer"><a href="#/regulation">Review historical and indexed material evidence →</a><span>No current formulation or legal requirement established.</span></div>
      </section>
      <div className="client-coverage">{coverage}</div>
    </div>
  </section>;
}
