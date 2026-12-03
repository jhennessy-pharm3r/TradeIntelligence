import {history,summarizeHistory} from './stago-history/model.ts';
import {archiveCoverageMetric} from './archive-coverage-metrics.ts';
import {canonicalEvidenceCounts,selectClaimMetric} from './intelligence-metrics.ts';
import {routeHref,topics,type Claim,type Release,type Route,type Topic} from './model.ts';
import {selectFacilityEvidence} from './fda-facility-evidence.ts';
import {executiveQuestionCohorts} from './executive-question-cohorts.ts';
import {partnerLeadCoverageFor} from './partner-lead-evidence.ts';
import {dataset as administrativeReference} from '../lanes/f-administrative/screen.mjs';

export const dashboardLabels:Record<Route['page'],string>={
  overview:'Executive overview',organization:'Organization',products:'Products & materials',trade:'Global trade',
  partners:'Trading partners',regulation:'Regulatory exposure',evidence:'Evidence library',
};
export type DashboardMetric={id:string,label:string,value:number|null,unit?:string,method:string,href?:string};
export type ChartDatum={id:string,label:string,count:number,note:string,href?:string};
export type DashboardChart={id:string,title:string,scope:string,rows:ChartDatum[]};
export type DecisionMetric={topic:Topic; label:string; value:number|null; status?:string; unit?:string; note:string; href:string};
export type DashboardScope={label:string,summary:string,metrics:DashboardMetric[],decisionMetrics?:DecisionMetric[],chart?:DashboardChart,checks?:{label:string,state:string,note:string,href?:string}[]};

const historicalOverview=summarizeHistory(history.rows);
const count=(rows:Claim[],predicate:(row:Claim)=>boolean)=>selectClaimMetric('published-findings',rows.filter(predicate)).value;
const groups=(definitions:readonly [string,string,string,(c:Claim)=>boolean][],visible:Claim[])=>definitions.map(([id,label,note,test])=>
  ({id,label,note,count:count(visible,test)}));
const isRefusal=(r:Claim)=>r.grain==='FDA refusal line';
const productGroups=[
  ['catalogue','Catalogue observations','One exact REF and publication edition pair, not a distinct product.',c=>!!c.catalogueScope],
  ['udi','AccessGUDID identities','One published primary DI on an exact reported device record.',c=>!!c.udiScope],
  ['decision','FDA 510(k) decisions','One historical FDA 510(k) decision record.',c=>c.grain==='FDA 510(k) decision'],
  ['other-decision','Other FDA decision','One separate historical FDA premarket decision.',c=>c.grain==='FDA premarket decision'],
  ['mdall','Canadian licence–device records','One original Health Canada licence/device pair, not one product or current authorization.',c=>!!c.mdallScope],
  ['insert','Officially indexed inserts','One source-indexed attachment observation, not a verified original attachment.',c=>!!c.insertScope],
] satisfies [string,string,string,(c:Claim)=>boolean][];
const orgGroups=[
  ['history','Corporate history','Dated or undated corporate-profile observations; not counted as entities or ownership intervals.',c=>!!c.corporateProfile],
  ['role','Reported functional roles','Exact reported role observations. A role is not proof of control or current operations.',c=>!!c.roleProfile],
  ['other','Other organization facts','Published organization facts outside the first two groups, not a site count.',c=>!c.corporateProfile&&!c.roleProfile],
] satisfies [string,string,string,(c:Claim)=>boolean][];
const access=[
  ['original-bytes','Original bytes checked','An original response was retained and independently hashed.'],
  ['official-index','Official index only','A government index supports scoped fields; original document bytes are not verified here.'],
  ['first-party-record','First-party record','The party reported the facts; no exact original byte hash is published in this release.'],
] as const;
const pageLink=(route:Route,page:Topic)=>routeHref({...route,page,record:''});
const evidenceLink=(route:Route,view:'published'|'sources'|'held',original=false)=>{
  const base=pageLink(route,'evidence');
  const options=new URLSearchParams({'at-view':view});
  if(original)options.set('at-evidence-sources-f-source_class',JSON.stringify('Original bytes verified'));
  return base+(base.includes('?')?'&':'?')+options.toString();
};

export function getDashboardScope(release:Release,route:Route,visible:Claim[]):DashboardScope{
  const filtered=!!(route.q||route.jurisdiction);
  const inView=filtered?'Matches your evidence search and jurisdiction.':'All published evidence for this view.';
  const evidenceCounts=canonicalEvidenceCounts(visible);
  const sourceKeys=new Set(selectClaimMetric('contributing-sources',visible).keys);
  const sources=release.sources.filter(s=>sourceKeys.has(s.id));
  const original=sources.filter(s=>s.accessMethod==='original-bytes').length;
  const scoped=(values:Partial<DashboardScope>):DashboardScope=>({label:dashboardLabels[route.page],summary:inView,metrics:[],...values});
  const stat=(id:string,label:string,value:number|null,method:string,href?:string,unit?:string):DashboardMetric=>({id,label,value,method,href,unit});
  switch(route.page){
    case 'overview': {
      const decisions=executiveQuestionCohorts(visible,route);
      const addresses=new Set(selectFacilityEvidence({...route,page:'organization',record:''}).flatMap(row=>row.kind==='facility'?[row.fei]:[])).size;
      const refs=selectClaimMetric('catalogue-ref-strings',visible).value;
      const refusalLines=evidenceCounts.refusalLines;
      const externalRoles=selectClaimMetric('qualifying-external-roles',visible).value;
      const regulationRecords=count(visible,c=>c.topic==='regulation');
      const decision=(topic:Topic,label:string,value:number|null,note:string,status?:string,unit?:string):DecisionMetric=>
        ({topic,label,value,note,status,unit,href:pageLink(route,topic)});
      return scoped({decisionMetrics:[
        decision('organization','Where is the group documented?',addresses,'FDA-filed addresses, not a verified operating footprint.',undefined,'filed FDA establishment IDs'),
        {...decision('products','Which products are documented?',refs,'Exact catalogue strings across editions, not unique products or formulas.',undefined,'distinct catalogue REFs'),
          href:pageLink(route,'products')+(route.q||route.jurisdiction?'&':'?')+new URLSearchParams({'at-published-evidence-f-grain':JSON.stringify('Catalogue observation')})},
        filtered?decision('trade','What FDA activity is documented?',null,refusalLines+' published FDA refusal '+(refusalLines===1?'line':'lines')+' in view; historical archive cohort has separate filters. Company shipment volume not measured.','Not measured'):
          decision('trade','What FDA activity is documented?',historicalOverview.total,'Reviewed upstream: '+historicalOverview.by.fei.size+' reported manufacturer FEIs, '+archiveCoverageMetric.current.receiptMonths+'/'+archiveCoverageMetric.current.listedMonths+' publisher months with receipts. Company shipments, ownership and refusal rates not measured. '+refusalLines+' published FDA refusal lines are separate.',undefined,'FEI-selected FDA line observations'),
        decision('partners','Are any external firms verified?',externalRoles||null,externalRoles?'This is a count of qualifying roles, not unique companies.':'No qualifying external role is published in this scope. Reviewed leads are not partners.',externalRoles?undefined:'Not verified',externalRoles?'qualifying published roles':undefined),
        decision('regulation','Which rules apply to the company?',null,regulationRecords?'Check the scope of each published finding; individual applicability is not established.':'No company-specific applicability is published; U.S. examples are hypothetical.','Not assessed'),
        {...decision('evidence','How well is this evidence supported?',evidenceCounts.sources,original+' with verified original bytes; not a measure of company coverage.',undefined,'contributing public sources'),href:evidenceLink(route,'sources')},
      ],checks:[
        {label:'Is this a verified operating location?',state:'Separate the address and the activity',note:'Match the reported address and activity period before treating it as an operating location.',href:pageLink(route,'organization')},
        {label:'Can I quantify company shipments?',state:'Not measured',note:'Find admissible company shipment evidence before calculating company exposure or a refusal rate.',href:pageLink(route,'trade')},
        {label:'Is a reported participant independent?',state:'Not established by a role alone',note:'Confirm the legal entity and independence at the reported role date before listing it as external.',href:evidenceLink({...route,q:'',jurisdiction:''},'held')}],
        chart:{id:'overview-topics',title:'What the evidence covers',scope:'Each published finding is counted once in its own section. No listed company assessment or verified partner does not establish absence of either.',
        rows:topics.map(topic=>({id:topic,label:dashboardLabels[topic],count:count(visible,c=>c.topic===topic),note:decisions[topic].metric+' · '+decisions[topic].summary,href:pageLink(route,topic)}))},
        metrics:[stat('overview-docs','Published findings',evidenceCounts.claims,'Distinct published claims matching the current evidence filters.',pageLink(route,'evidence')),
          stat('overview-sources','Public source records',evidenceCounts.sources,'Distinct contributing records, including '+original+' with a checked original hash.',pageLink(route,'evidence')),
          stat('overview-refusals','FDA refusal lines',evidenceCounts.refusalLines,'Published FDA refusal lines in scope; not shipments or rates.',pageLink(route,'trade'))]});
    }
    case 'organization':
      return scoped({summary:inView+' Registered addresses and company-reported locations are not confirmed operating sites.',
        metrics:[stat('org-docs','Organization findings',evidenceCounts.claims,'Distinct approved Organization findings under the current evidence filters.', '#dashboard-analytical-register'),
          stat('org-history','Corporate history records',count(visible,c=>!!c.corporateProfile),'One approved corporate-profile record per exact finding; not a count of ownership edges.','#org-analytics-timeline'),
          stat('org-geography','Evidence jurisdictions',new Set(visible.flatMap(c=>c.jurisdiction?[c.jurisdiction]:[])).size,'Unique named issuer/evidence jurisdictions; not locations or current footprint.')],
        chart:{id:'org-grains',title:'Organization evidence by type',scope:'Mutually exclusive groups of scoped claims.',rows:groups(orgGroups,visible)}});
    case 'products':
      return scoped({summary:inView+' Catalogue references, device identifiers, decisions and country registers remain distinct.',
        metrics:[stat('products-docs','Product findings',evidenceCounts.claims,'Distinct approved Products findings in the current view.','#dashboard-analytical-register'),
          stat('products-refs','Catalogue REF strings',selectClaimMetric('catalogue-ref-strings',visible).value,'One count per distinct exact REF among scoped catalogue observations, across editions.'),
          stat('products-materials','Formulation coverage',null,'No company-wide formulation denominator is established. Do not infer ingredients from product or assay names.','#dashboard-methodology')],
        chart:{id:'product-cohorts',title:'Product evidence by record type',scope:'Published records only. This is not the product master or market coverage.',rows:groups(productGroups,visible)}});
    case 'trade': {
      const coverage=archiveCoverageMetric.current;
      const years=new Map<string,number>();
      const seen=new Set<string>();
      for(const c of visible.filter(isRefusal)){if(seen.has(c.id))continue;seen.add(c.id);const year=c.date?.slice(0,4)??'Undated';years.set(year,(years.get(year)??0)+1);}
      return scoped({summary:inView+' FDA refusal lines are not shipments, volumes or rates.',
        metrics:[stat('trade-refusals','FDA refusal lines',evidenceCounts.refusalLines,'One count per exact published FDA refusal line matching the evidence filters.','#dashboard-analytical-register'),
          stat('trade-receipts','Upstream archive months',coverage.receiptMonths,'Pinned ImportDemo whole archive hashes; current FDA publisher inventory lists '+coverage.listedMonths+' months. Not an independent replay or company coverage. Unchanged by company filters.','#trade-coverage',`of ${coverage.listedMonths} currently listed`),
          stat('trade-volumes','Company shipment volumes',null,'No independently admitted Shipment Details rows or verified denominator.','#trade-coverage')],
        chart:{id:'trade-dates',title:'Observed FDA refusal lines by year',scope:'Calendar year of the exact recorded FDA refusal date; years without observations are not plotted as zero.',rows:Array.from(years).sort(([a],[b])=>a.localeCompare(b)).map(([id,count])=>({id,label:id,count,note:'Published FDA refusal lines for this record year, within the current evidence filters.'}))}}); }
    case 'partners': {
      const held=partnerLeadCoverageFor({...route,page:'evidence'});
      const roles=selectClaimMetric('qualifying-external-roles',visible).value;
      return scoped({summary:'A documented commercial role and dated legal independence are both needed. Unresolved affiliation does not make a company a verified partner.',
        metrics:[stat('partner-verified','External companies',null,'No company cohort can be quantified solely from role-reporting records.','#dashboard-analytical-register'),
          stat('partner-claims','Published qualifying roles',roles,'Count of exact canonical role claims, not independent companies or business ties.','#dashboard-analytical-register'),
          stat('partner-held','Reviewed role leads',held?.leads.length??null,held?'Separate fixed reviewed lead cohort. Held leads are not verified external relationships.':'Fixed lead cohort is available in an unfiltered Evidence view only.',held?evidenceLink({...route,q:'',jurisdiction:''},'held'):undefined)],
        checks:[{label:'Documented role',state:'Evidence needed for each entity',note:'A regulator role, contract or notice must identify the specific participant and role.'},
          {label:'External legal independence',state:'No qualifying cohort',note:'Affiliation and effective dates must be established separately; absence of data is not independence.'},
          {label:'Relationship network',state:'Not measured',note:'No verified external edge is available for plotting.'}]}); }
    case 'regulation': {
      const showUsReference=!route.q&&(!route.jurisdiction||route.jurisdiction==='US');
      return scoped({summary:'Review dated references and missing evidence. Separate hypothetical checks are not legal assessments of the company.',
        metrics:[stat('regulation-published','Published exposure findings',evidenceCounts.claims,'Exact canonical regulatory findings matching this view; zero published does not establish no obligation.','#dashboard-analytical-register'),
          stat('regulation-company','Company applicability',null,'Public evidence does not establish product-specific applicability; verify scope and actual inputs.','#dashboard-methodology'),
          stat('regulation-reference','U.S. reference topics',showUsReference?administrativeReference.topics.length:null,
            showUsReference?'Separate source-reviewed hypothetical administrative topics, not applicable-product findings.':'This fixed U.S. reference cohort does not match the active search or evidence jurisdiction.','#admin-evidence-screen-title')],
        checks:showUsReference?administrativeReference.topics.map(t=>({label:t.authority+' · '+t.label,
          state:'Hypothetical only',note:`Snapshot ${t.asOf}; ${t.checks.length} evidence checks. No company applicability assessment.`})):
          [{label:'Company conclusion',state:'Not assessed',note:'The fixed U.S. hypothetical topic matrix is unavailable in the current scope. No product obligation, permit status or compliance result is implied.'}]}); }
    case 'evidence':
      return scoped({summary:inView+' Access methods distinguish original bytes, official indexes and first-party observations.',
        metrics:[stat('evidence-findings','Published findings',evidenceCounts.claims,'Distinct validated claims in this filtered view.',evidenceLink(route,'published')),
          stat('evidence-sources','Contributing public sources',evidenceCounts.sources,'Distinct sources associated with the same findings; one source may support several findings.',evidenceLink(route,'sources')),
          stat('evidence-originals','Original-byte receipts',original,'Distinct contributing sources with an original-byte hash; not an overall completeness rate.',evidenceLink(route,'sources',true))],
        chart:{id:'source-access',title:'Source validation coverage',scope:'One contributing source per exact access method, within the current evidence filters.',
          rows:access.map(([id,label,note])=>({id,label,note,count:sources.filter(s=>s.accessMethod===id).length}))}});
  }
}
