import {RetiredMarketView,retiredScope,retiredTitle} from './RetiredMarketView';
import {MdallCanonicalDetail} from './MdallCanonicalDetail';
import React, {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {parseRoute,routeHref,selectClaims,validateRelease,summarizeEvidence,catalogueFileClaims,topics, type Route,type Release,type Topic} from './model';
import './style.css';
import {ApplicationShell,PageHeading,sections} from './ApplicationShell';
import {GermanyRefusalReport} from './GermanyRefusalReport';
import {TwDdiAffectedImports} from './TwDdiAffectedImports';
import {TwAdditionalImportNotices} from './TwAdditionalImportNotices';
import {TwVwfAgCustomerStock} from './TwVwfAgCustomerStock';
import {ShipmentReceiptCalendar} from './ShipmentReceiptCalendar';
import {archiveCoverageMetric} from './archive-coverage-metrics';
import {OriginalFdaRefusalArchiveAudit} from './OriginalFdaRefusalArchiveAudit';
import {FdaRollingRefusalCoverage} from './FdaRollingRefusalCoverage';
import {FdaRecoveredRefusalArchives} from './FdaRecoveredRefusalArchives';
import {FdaRoleScreen} from './FdaRoleScreen';
import {FdaRegistrationReference} from './FdaRegistrationReference';
import {MhraPardGuidance} from './MhraPardGuidance';
import {MhraStagoRoleReader} from './MhraStagoRoleReader';
import {CaLicenceReference} from './CaLicenceReference';
import {ProductPassports} from './ProductPassports';
import {ProductRegisterCoverage} from './ProductRegisterCoverage';
import {CanadaLicenceCohort} from './CanadaLicenceCohort';
import {selectCanadaLicenceCohort} from './canada-mdall-licence-cohort';
import {ChileStagoAward} from './ChileStagoAward';
import {KyjovServiceOrder} from './KyjovServiceOrder';
import {CzechProcurementCases} from './CzechProcurementCases';
import {SpainCoagulationContracts} from './SpainCoagulationContracts';
import {SpainHistoricalProcurement} from './SpainHistoricalProcurement';
import {SpainPallarsBerga} from './SpainPallarsBerga';
import {BulovkaServiceOrders} from './BulovkaServiceOrders';
import {ArgentinaTcoagProcurement} from './ArgentinaTcoagProcurement';
import {TarrantQuantraPricing} from './TarrantQuantraPricing';
import {CagliariStagoAward} from './CagliariStagoAward';
import {QuantraProductEvidence} from './QuantraQplusLot';
import {AntiXaRecallComparison} from './AntiXaRecallComparison';
import {FreeProteinSSafetyEvidence} from './FreeProteinSSafetyEvidence';
import {CanadaStagoAnalyzerAward} from './organization-procurement/CanadaStagoAnalyzerAward';
import {JacksonStagoAwards} from './organization-procurement/JacksonStagoAwards';
import {CookCountyStagoHistory} from './organization-procurement/CookCountyStagoHistory';
import {UicStagoStarMax} from "./organization-procurement/UicStagoStarMax";
import {EctorWindomStago} from "./organization-procurement/EctorWindomStago";
import {SthemoDdiMSafetyEvidence} from './SthemoDdiMSafetyEvidence';
import {SthemoDdiMalaysiaRegistrationEvidence} from './SthemoDdiMalaysiaRegistrationEvidence';
import {BrazilNotificationHistory} from './BrazilNotificationHistory';
import {MalaysiaTcoagRegistrationScope} from './MalaysiaTcoagRegistrationScope';
import {BrazilSticHitHolder} from './BrazilSticHitHolder';
import {MalaysiaSticHitScope} from './MalaysiaSticHitScope';
import {EuSticHitEvidence} from './EuSticHitEvidence';
import {QLabsMarketScope} from './QLabsMarketScope';
import {TcoagFilingComparison} from './TcoagFilingComparison';
import {WorkcellSourceContext} from './WorkcellSourceContext';
import {DestinyMaxNameOverlap} from './DestinyMaxNameOverlap';
import {EvidenceExport} from './EvidenceExport';
import {catalogueLabel} from './catalogue-policy';
import {CatalogueSourceReader} from './CatalogueSourceReader';
import {CoagOneCatalogueComparison,isCoagOneServerRecord} from './CoagOneCatalogueComparison';
import {EudamedDeviceEvidence} from './EudamedDeviceEvidence';
import {EudamedTcoagEvidence} from './EudamedTcoagEvidence';
import {EudamedQuantraEvidence} from './EudamedQuantraEvidence';
import {EudamedStaInstruments} from './EudamedStaInstruments';
import {EudamedSupplementalEvidence} from './EudamedSupplementalEvidence';
import {OrganizationStructure,FunctionalRoleDetails} from './OrganizationStructure';
import {PakistanReportedRoles} from './PakistanReportedRoles';
import {FrSireneEstablishments} from './FrSireneEstablishments';
import {UkStagoCompanyRegister} from './UkStagoCompanyRegister';
import {StagoCanadaOrganization} from './StagoCanadaOrganization';
import {QuebecStagoProcurement} from './QuebecStagoProcurement';
import {FederalStagoContractHistory} from './organization-procurement/FederalStagoContractHistory';
import {EsBormeRegisteredOffice} from './EsBormeRegisteredOffice';
import {OrganizationCandidateRoster} from './OrganizationCandidateRoster';
import {FdaFacilityEvidence} from './FdaFacilityEvidence';
import {selectedFacilityEvidence} from './fda-facility-evidence';
import {VnEquipmentInsert} from './VnEquipmentInsert';
import {DecisionEvidence} from './DecisionEvidence';
import {FdaHistoricalDecisionEvidence} from './FdaHistoricalDecisionEvidence';
import {CanadaUsHistoricalRecallEvidence} from './CanadaUsHistoricalRecallEvidence';
import {HistoricalRecallSearch} from './HistoricalRecallSearch';
import {StaclotLotEvidence} from './StaclotLotEvidence';
import {FdaK263879DecisionEvidence} from './FdaK263879DecisionEvidence';
import {StGenesiaResearchEvidence} from './StGenesiaResearchEvidence';
import {ExpertCorModelEvidence} from './ExpertCorModelEvidence';
import {NeoplastineJuly2018Evidence} from './NeoplastineJuly2018Evidence';
import {QStatDecisionSources} from './QStatDecisionSources';
import {QStatObstetricRegistries} from './QStatObstetricRegistries';
import {QPlusPediatricStudies} from './QPlusPediatricStudies';
import {FdaDeNovoEvidence} from './FdaDeNovoEvidence';
import {TcoagCroHistory} from './TcoagCroHistory';
import {LemgoGleifReporting} from './LemgoGleifReporting';
import {HemoSonicsCompletion} from './HemoSonicsCompletion';
import {EofInvimaLotNotices} from './EofInvimaLotNotices';
import {PublicProcurementEvidence} from './PublicProcurementEvidence';
import {SdsIndexCoverage} from './SdsIndexCoverage';
import {MarketEvidenceDetails} from './MarketEvidence';
import {RefusalChargeEvidence} from './RefusalChargeEvidence';
import {corporateKinds} from './partner-policy';
import {StagoClientOverview} from './StagoClientOverview';
import {executiveQuestionCohorts} from './executive-question-cohorts';
import {EvidenceGlossary} from './EvidenceGlossary';
import {PartnerLeadEvidence} from './PartnerLeadEvidence';
import {UdiLabelerScreen} from './UdiLabelerScreen';
import {useFindingFocus} from './finding-focus';
import {useEvidenceSearchRoute} from './route-search';
import {evidenceJurisdictionOptions} from './evidence-jurisdiction-options';
import {EnterpriseDashboard} from './EnterpriseDashboard';
import {CanonicalFindingRegister,EvidenceLibraryRegister} from './analytics/EvidenceLibraryRegister';
import {canonicalFindingRows} from './analytics/evidence-register';
import {EvidenceRepositoryScopeControls} from './analytics/EvidenceRepositoryScopeControls';
import {carryEvidenceRepositoryScope,filterEvidenceRepositoryClaims,hasEvidenceRepositoryScope,readEvidenceRepositoryScope} from './analytics/evidence-repository-scope';
import {carryAnalysisParams} from './analytics/analytical-table';
import {useAnalyticalHash} from './analytics/AnalyticalTable';
import {OrganizationAnalytics} from './OrganizationAnalytics';
import {DashboardTradeRegister} from './DashboardTradeRegister';
import {ProductAnalytics} from './ProductAnalytics';
import {StagoListingDirectory} from './StagoListingDirectory';
import {MaterialEvidence} from './MaterialEvidence';
import {RegulatorySourceRegister} from './RegulatorySourceRegister';
import {RegulatoryExposureOverview} from './RegulatoryExposureOverview';
import {MaterialAssessmentWorkspace} from './material-assessment/MaterialAssessmentWorkspace';
import {PublicWorkspaceLinks,PublicWorkspacePanel,usePublicWorkspaceFocus} from './PublicWorkspaceNavigation';
import {isPublicWorkspace,parsePublicWorkspace,publicWorkspaces,type PublicWorkspace} from './public-workspaces';
import {useHardwareMaterialNavigation} from './material-navigation';
import {GeographicAtlas} from './atlas/GeographicAtlas';
import {readAtlasWorkspace,writeAtlasWorkspace} from './atlas/atlas-location';
import {atlasIsAvailable,dashboardGeography,dashboardRouteHref,dashboardScopeHref} from './dashboard-route';
import {facilitiesAtlasEvidenceHref,facilitiesTitle,facilitiesWorkspaceHref,keepFacilitiesWorkspace,readsFacilitiesWorkspace} from './facilities-workspace';
import {ProductNetwork} from './ProductNetwork';
import {readNetworkFilters} from './product-network';
import {globalNetworkEntryHref,globalNetworkHref,globalNetworkPath,globalNetworkTitle,readGlobalNetwork} from './global-network-route';
import {Product360} from './Product360';
import {buildProduct360} from './product-360';
import {InvestigationScopeFilters,InvestigationScopeSummary,InvestigationMaterialEvidence} from './InvestigationScopeFilters';
import {buildInvestigationIndex,hasInvestigationParameters,readInvestigationScope,resolveInvestigationScope,filterInvestigationRows,projectInvestigationGraph,
  preserveInvestigationScope,resetInvestigationScope,writeInvestigationScope,type InvestigationScope,type InvestigationDimension} from './stago-investigation-scope';
import {readAssessmentJurisdiction,retainAssessmentJurisdictionHref} from './assessment-jurisdiction-scope';

const questions: Record<Topic,string>={organization:'Who is in the group, and where do they operate?',products:'What does the group make and sell?',trade:'Where is trade publicly observable?',partners:'Which external partners are verified?',regulation:'Which obligations may apply?',evidence:'How much of the picture can we verify?'};
const countryName=(id:string)=>new Intl.DisplayNames(['en'],{type:'region'}).of(id)||id;
declare const __RELEASE_CONTENT_SHA256__: string;
const emptyNetworkRoute:Route={page:'overview',q:'',jurisdiction:'',record:''};
function parseAppRoute(hash:string):Route{
  const scope=readGlobalNetwork(hash);
  return scope?scope.status==='valid'?scope.route:emptyNetworkRoute:parseRoute(hash);
}
function appGeography(hash:string){
  const scope=readGlobalNetwork(hash);
  return scope?scope.status==='valid'?scope.geography:'':dashboardGeography(hash);
}
function App({workspacePanels}:{workspacePanels:Partial<Record<PublicWorkspace,React.ReactNode>>}){
  const {route,setRoute,searchText,setDraft,searchInput}=useEvidenceSearchRoute(()=>parseAppRoute(location.hash));
  const dashboardHash=useAnalyticalHash();
  const networkScope=readGlobalNetwork(dashboardHash);
  const networkWorkspace=networkScope!==null;
  const parsedInvestigation=useMemo<InvestigationScope>(()=>{
    // Legacy views and independent URL namespaces keep their original semantics.
    return hasInvestigationParameters(dashboardHash)?readInvestigationScope(dashboardHash):{status:'unfiltered'};
  },[dashboardHash]);
  const networkTitle=useRef<HTMLHeadingElement>(null);
  const pendingNetworkFocus=useRef<string|null>(networkWorkspace?dashboardHash:null);
  const planNetworkFocus=(target:string)=>{if(target!==location.hash)pendingNetworkFocus.current=target;};
  const planNetworkLinkFocus=(event:React.MouseEvent<HTMLAnchorElement>)=>{
    if(!event.defaultPrevented&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)
      planNetworkFocus(event.currentTarget.hash);
  };
  useLayoutEffect(()=>{
    const target=pendingNetworkFocus.current;
    pendingNetworkFocus.current=null;
    // Deep links and explicit entries get the heading. Native history returns
    // are left to the Network's exact record/opener focus handling.
    if(networkWorkspace&&target===dashboardHash)networkTitle.current?.focus();
  },[dashboardHash,networkWorkspace]);
  const retired=retiredScope(dashboardHash);
  const marketMode=retired!==null;
  const facilitiesWorkspace=readsFacilitiesWorkspace(dashboardHash);
  const requestedWorkspace=parsePublicWorkspace(dashboardHash);
  const publicWorkspace=requestedWorkspace&&workspacePanels[requestedWorkspace]!=null?requestedWorkspace:null;
  const enabledWorkspaces=Object.keys(workspacePanels).filter(isPublicWorkspace);
  const publicWorkspaceTitle=useRef<HTMLHeadingElement>(null);
  usePublicWorkspaceFocus(publicWorkspace,publicWorkspaceTitle);
  const [geography,setGeography]=useState(()=>appGeography(location.hash));
  const [release,setRelease]=useState<Release>();
  const graph=useMemo(()=>release?buildProduct360(release):undefined,[release]);
  const investigationIndex=useMemo(()=>release&&graph?buildInvestigationIndex(release,graph):undefined,[release,graph]);
  const investigation=useMemo(()=>investigationIndex?resolveInvestigationScope(investigationIndex,parsedInvestigation):
    parsedInvestigation.status==='blocked'?parsedInvestigation:{status:'unfiltered'} as const,[investigationIndex,parsedInvestigation]);
  const activeInvestigation=investigation.status==='selected'?investigation:undefined;
  const scopedGraph=useMemo(()=>graph&&investigation.status==='selected'?projectInvestigationGraph(graph,investigation):undefined,[graph,investigation]);
  const [problem,setProblem]=useState(false);
  const [attempt,retry]=useState(0);
  // Retired or blocked entry points do not load a dataset or broaden filters.
  // Once an eligible section opens, keep the validated release across tabs.
  const evidenceEntry=!marketMode&&networkScope?.status!=='blocked'&&parsedInvestigation.status!=='blocked';
  const [releaseRequested,requestRelease]=useState(evidenceEntry);
  useEffect(()=>{if(evidenceEntry)requestRelease(true);},[evidenceEntry]);
  useEffect(()=>{if(!releaseRequested)return;const controller=new AbortController();setProblem(false);fetch(import.meta.env.BASE_URL+'data/release.json?v='+__RELEASE_CONTENT_SHA256__,{signal:controller.signal})
    .then(res=>{if(!res.ok)throw Error('Public release unavailable');return res.json();})
    .then(raw=>setRelease(validateRelease(raw)))
    .catch(()=>{if(!controller.signal.aborted)setProblem(true);});
    return()=>controller.abort();},[attempt,releaseRequested]);
  useEffect(()=>{
    if(route.page!=='partners'||!route.record||investigation.status==='blocked')return;
    const moved=release?.claims.find(c=>c.id===route.record&&c.roleProfile&&c.topic!=='partners');
    if(!moved)return;
    const target={...route,page:moved.topic};
    const href=investigation.status==='selected'?preserveInvestigationScope(dashboardHash,routeHref(target)):routeHref(target);
    if(!href)return;
    const oldURL=location.href;
    window.history.replaceState(window.history.state,'',href);setRoute(target);
    if(investigation.status==='selected')window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
  },[route,release,setRoute,dashboardHash,investigation.status]);
  const keepInvestigation=(target:string,source=dashboardHash)=>{
    if(retired||publicWorkspace)return target;
    // Assessment context only applies within its own Regulatory workspace.
    if(readAssessmentJurisdiction(source)&&readAssessmentJurisdiction(target)){
      const retained=retainAssessmentJurisdictionHref(target,source);
      if(!retained)return source;
      target=retained;
    }
    if(!hasInvestigationParameters(source))return target;
    return preserveInvestigationScope(source,target)??source;
  };
  const go=(next:Partial<Route>,submitted=false)=>{
    // The visible URL may already have moved before its hashchange is delivered.
    const current=location.hash;
    const scope=readGlobalNetwork(current);
    if(scope?.status==='blocked')return;
    const target={...parseAppRoute(current),record:'',...next};
    const hash=scope?globalNetworkHref(target,scope.geography,scope.investigation):
      keepInvestigation(carryEvidenceRepositoryScope(keepFacilitiesWorkspace(dashboardScopeHref(target,current),readsFacilitiesWorkspace(current)),current),current);
    if(hash===current&&readAssessmentJurisdiction(current)?.status==='blocked')return;
    if(location.hash!==hash)location.hash=hash;
    // Commit now so a following edit cannot land on the previous route.
    flushSync(()=>{if(submitted)setDraft(null);setRoute(target);});
  };
  // One actual evidence hash for the selected row cohort, record links and downloads.
  const evidenceHash=route.page==='evidence'?location.hash:dashboardHash;
  const repositoryScope=route.page==='evidence'?readEvidenceRepositoryScope(evidenceHash):null;
  const pageScope=parseRoute(evidenceHash);
  const repoReady=pageScope.page===route.page&&pageScope.q===route.q&&
    pageScope.jurisdiction===route.jurisdiction&&pageScope.record===route.record&&dashboardHash===evidenceHash;
  const pageClaims=release?[...filterInvestigationRows(selectClaims(release,route),c=>c.id,'canonicalClaimIds',investigation)]:[];
  const visible=release&&route.page==='evidence'
    ?filterEvidenceRepositoryClaims(pageClaims,release.sources,repoReady?repositoryScope:null):pageClaims;
  const evidenceNarrowed=route.page==='evidence'&&(!repositoryScope||hasEvidenceRepositoryScope(repositoryScope));
  const scopedReport=release?.tradeCoverage.scopedRefusalReport;
  const visibleMetrics=summarizeEvidence(visible);
  const executiveAnswers=route.page==='overview'?executiveQuestionCohorts(visible,route):null;
  const recordsBySource=new Map<string,typeof visible>();
  for(const claim of visible){
    const same=recordsBySource.get(claim.sourceId);
    if(same)same.push(claim);else recordsBySource.set(claim.sourceId,[claim]);
  }
  const sourceRecords=release?.sources.filter(s=>recordsBySource.has(s.id))??[];
  const detail=route.record?visible.find(x=>x.id===route.record):undefined;
  const facilityRecord=!activeInvestigation||facilitiesWorkspace?selectedFacilityEvidence(route):undefined;
  const {mainNode,detailNode,findingsHeading,onFindingLink,rememberFindingOpener}=useFindingFocus(route,detail?.id,!!release&&(route.page!=='evidence'||repoReady),!!facilityRecord);
  useEffect(()=>{
    const sync=(event:HashChangeEvent)=>{rememberFindingOpener(event);flushSync(()=>{setRoute(parseAppRoute(location.hash));setGeography(appGeography(location.hash));});};
    window.addEventListener('hashchange',sync);
    return()=>window.removeEventListener('hashchange',sync);
  },[rememberFindingOpener,setRoute]);
  useHardwareMaterialNavigation();
  const source=detail&&release?.sources.find(s=>s.id===detail.sourceId);
  const filtering=!!(route.q||route.jurisdiction||activeInvestigation);
  const workspaceRequested=!networkWorkspace&&atlasIsAvailable(route.page)&&readAtlasWorkspace(dashboardHash).workspace;
  const atlasWorkspace=workspaceRequested&&!route.record;
  const routeTitle=facilitiesWorkspace?facilitiesTitle:sections[route.page];
  useEffect(()=>{document.title=(retired?retiredTitle(retired):publicWorkspace?publicWorkspaces[publicWorkspace].title:networkWorkspace?globalNetworkTitle:atlasWorkspace?'Global atlas':routeTitle)+' · Pharm3r Trade Intelligence';},[publicWorkspace,networkWorkspace,atlasWorkspace,routeTitle,retired]);
  const previousWorkspace=useRef({page:route.page,record:route.record,active:atlasWorkspace});
  const workspaceTitle=useRef<HTMLHeadingElement>(null);
  const priorFacilities=useRef(facilitiesWorkspace);
  useLayoutEffect(()=>{
    if(facilitiesWorkspace&&!priorFacilities.current&&!route.record&&!atlasWorkspace)workspaceTitle.current?.focus();
    priorFacilities.current=facilitiesWorkspace;
  },[facilitiesWorkspace,route.record,atlasWorkspace]);
  const workspaceEntry=useRef<HTMLAnchorElement>(null);
  useLayoutEffect(()=>{
    const prior=previousWorkspace.current;
    previousWorkspace.current={page:route.page,record:route.record,active:atlasWorkspace};
    // Do not supersede exact record opener restoration on native Back.
    if(!prior.record&&!route.record&&prior.active!==atlasWorkspace){
      if(atlasWorkspace)workspaceTitle.current?.focus();
      else if(prior.page===route.page)workspaceEntry.current?.focus();
    }
  },[atlasWorkspace,route.page,route.record]);

  const layoutLink=(page:Route['page'],record='')=>keepInvestigation(workspaceRequested&&route.record&&!record&&page===route.page?
    dashboardScopeHref({...route,page,record},dashboardHash):carryEvidenceRepositoryScope(dashboardRouteHref({...route,page,record},geography),evidenceHash));
  const selectGeography=(value:string)=>{
    const href=keepInvestigation(keepFacilitiesWorkspace(carryAnalysisParams(dashboardRouteHref(parseRoute(location.hash),value),location.hash),readsFacilitiesWorkspace(location.hash)),location.hash);
    if(href!==location.hash)location.hash=href;
  };
  const atlasScope=<p className={atlasWorkspace?'atlas-workspace-geography':undefined}><strong>Atlas geography {geography?'· '+countryName(geography):atlasWorkspace?'· all countries in scope':'· all selected layers'}</strong>. {!atlasWorkspace&&'This selection narrows eligible map roles and their table. Canonical charts and registers use the separate evidence jurisdiction and search controls.'}</p>;
  const atlas=!networkWorkspace&&release&&atlasIsAvailable(route.page)&&!route.record?<div className="dashboard-atlas-boundary" id="dashboard-atlas">
    {activeInvestigation&&<p className="notice"><strong>Separate location context.</strong> Company, product and material selections do not filter these map locations. A shared place does not establish a product, material or trade connection.</p>}
    {!atlasWorkspace&&atlasScope}
    <GeographicAtlas release={release} route={route} country={geography} onCountryChange={selectGeography} scopeEvidenceHref={facilitiesWorkspace?facilitiesAtlasEvidenceHref:undefined} workspaceScope={atlasWorkspace?atlasScope:undefined}/>
  </div>:undefined;
  const relatedLink=(c:Release['claims'][number],label?:string)=>{
    const allowed=!!release&&(!activeInvestigation||activeInvestigation.ids.canonicalClaimIds.has(c.id))&&selectClaims(release,{...route,page:c.topic}).some(x=>x.id===c.id);
    const broadened={...route,page:c.topic,record:c.id,q:c.relatedKey,jurisdiction:route.jurisdiction===c.jurisdiction?route.jurisdiction:''};
    return <><a data-finding-opener={'related:'+c.id+':'+(label??'')} href={allowed?layoutLink(c.topic,c.id):routeHref(broadened)}>{label??(c.catalogueScope?c.title+' · REF '+c.relatedKey+' · '+catalogueLabel(c.catalogueScope):c.title)}</a>{!allowed&&<small> · Outside your filters; opens in its documented scope</small>}</>;
  };
  const affiliation=detail?.roleProfile?.affiliationClaimId?release?.claims.find(c=>c.id===detail.roleProfile?.affiliationClaimId):undefined;
  const site=detail?.facilityClaimId?release?.claims.find(c=>c.id===detail.facilityClaimId):undefined;
  const jurisdictions=evidenceJurisdictionOptions(release?.claims.map(c=>c.jurisdiction)??[],route.page,route.jurisdiction);
  const blockedNetwork=networkScope?.status==='blocked'||(networkScope?.status==='valid'&&!!release&&
    !readNetworkFilters(dashboardHash,jurisdictions.published));
  const shellPage=marketMode?'market':publicWorkspace??(networkWorkspace?'global-network':atlasWorkspace?'global-atlas':facilitiesWorkspace?'facilities':route.page);
  const shellTitle=retired?retiredTitle(retired):publicWorkspace?publicWorkspaces[publicWorkspace].title:networkWorkspace?globalNetworkTitle:atlasWorkspace?'Global atlas':
    route.page==='overview'&&!facilitiesWorkspace?'Overview':route.page==='products'?'Product 360':route.page==='evidence'?'Evidence & coverage':routeTitle;
  const facilityEntryHref=keepInvestigation(facilitiesWorkspaceHref(marketMode||publicWorkspace?{page:'organization',q:'',jurisdiction:'',record:''}:route,marketMode||publicWorkspace?'':geography));
  const networkEntryHref=marketMode||publicWorkspace?globalNetworkPath:globalNetworkEntryHref(dashboardHash);
  // The Atlas entry keeps its existing route format and admitted role layers.
  // Other workspaces begin at the established overview atlas, without their table/detail selectors.
  // A bare landing URL renders Overview but has no hash route to extend.
  // Keep the Atlas entry in the app's hash, not the document query string.
  const atlasEntryHash=!dashboardHash||dashboardHash==='#/'?dashboardRouteHref(route,geography):dashboardHash;
  const atlasEntryBase=!networkWorkspace&&!marketMode&&!publicWorkspace&&atlasIsAvailable(route.page)
    ?route.record?dashboardScopeHref({...route,record:''},dashboardHash):atlasEntryHash
    :dashboardRouteHref({page:'overview',q:marketMode||publicWorkspace||blockedNetwork?'':route.q,
      jurisdiction:marketMode||publicWorkspace||blockedNetwork?'':route.jurisdiction,record:''},marketMode||publicWorkspace||blockedNetwork?'':geography);
  const atlasEntryHref=keepInvestigation(writeAtlasWorkspace(atlasEntryBase,{workspace:true}));
  const sectionHref=(page:Route['page']|'facilities'|'global-network'|'global-atlas')=>page==='global-network'?networkEntryHref:
    page==='global-atlas'?atlasEntryHref:page==='facilities'?facilityEntryHref:marketMode||publicWorkspace?'#/'+page:layoutLink(page);
  const facilityHrefFor=(target:Route)=>keepInvestigation(keepFacilitiesWorkspace(dashboardScopeHref(target,dashboardHash),true));
  const resetBase=networkWorkspace?globalNetworkHref(route,geography):keepFacilitiesWorkspace(dashboardRouteHref({...route,record:''},geography),facilitiesWorkspace);
  const investigationResetHref=resetInvestigationScope(dashboardHash)??resetBase;
  const setInvestigation=(key:InvestigationDimension,id:string)=>{
    // Consecutive edits can arrive before React observes the preceding hash event.
    const from=location.hash;
    const prior=hasInvestigationParameters(from)?readInvestigationScope(from):null;
    if(prior?.status==='blocked')return;
    const next=prior?.status==='selected'?{...prior.selection}:{};
    if(id)next[key]=id;else delete next[key];
    // This is an edit within the current local workspace, not a route jump.
    // Keep unrelated filters byte-for-byte, including ambiguous Atlas selectors;
    // only dismiss the prior canonical reader, which may no longer be in scope.
    const parts=from.split('?');
    if(parts.length>2||readGlobalNetwork(from)?.status==='blocked')return;
    const tokens=(parts[1]??'').split('&').filter(Boolean);
    let local:string[];
    try{local=tokens.filter(token=>decodeURIComponent(token.split('=',1)[0]).toLowerCase()!=='record');}
    catch{return;}
    const href=writeInvestigationScope(parts[0]+(local.length?'?'+local.join('&'):''),next);
    if(href&&href!==from)location.hash=href;
  };
  const blockedInvestigation=!retired&&!publicWorkspace&&investigation.status==='blocked';
  // Scope persists in links and URL state; exact readers and secondary
  // registers should not expose a global list of unrelated source identities.
  const investigationControls=!route.record&&!atlasWorkspace&&!facilitiesWorkspace&&
    (networkWorkspace||(['overview','products','regulation','evidence'] as Route['page'][]).includes(route.page));
  const publishedFilters=<form className="filters" role="search" autoComplete="off" onSubmit={e=>{e.preventDefault();const input=searchInput.current;if(input)go({q:input.value.trim().slice(0,160)},true);}}>
              <label>Search published evidence<input ref={searchInput} value={searchText} autoComplete="off" maxLength={160} onChange={e=>setDraft(e.currentTarget.value)} placeholder="Product, applicant or record ID"/></label><button type="submit">Search</button>
              <label>Evidence jurisdiction<select value={route.jurisdiction} onChange={e=>go({jurisdiction:e.target.value})}><option value="">{route.page==='products'||networkWorkspace?'All evidence jurisdictions':'All in this release'}</option>
                {jurisdictions.published.map(c=><option key={c} value={c}>{countryName(c)}</option>)}
                {!!jurisdictions.supporting.length&&<optgroup label={route.page==='organization'?'Supporting organization records':route.page==='regulation'?'Supporting product safety records':'Supporting product records'}>{jurisdictions.supporting.map(c=><option key={c} value={c}>{countryName(c)}</option>)}</optgroup>}
                {jurisdictions.retained&&<option value={jurisdictions.retained}>{countryName(jurisdictions.retained)}</option>}</select></label>
              {atlasWorkspace&&<button type="button" className="atlas-filter-shortcut" onClick={()=>{
                const panel=document.getElementById('dashboard-atlas');
                const country=panel?.querySelector<HTMLElement>('[aria-label="Atlas country selection"] button[aria-pressed="true"]')
                  ??panel?.querySelector<HTMLElement>('[aria-label="Atlas country selection"] button');
                if(country?.getClientRects().length){country.focus();return;}
                const show=Array.from(panel?.querySelectorAll<HTMLElement>('button[aria-expanded="false"]')??[]).find(button=>button.textContent==='Show evidence table');
                show?.click();
                requestAnimationFrame(()=>country?.focus());
              }}>Map geography: {geography?countryName(geography):'All countries'}</button>}
              {investigationControls&&investigationIndex&&<InvestigationScopeFilters index={investigationIndex} scope={investigation} onChange={setInvestigation} clearHref={investigationResetHref}/>}
              {(route.q||route.jurisdiction)&&<a className="app-clear-evidence" href={networkWorkspace?globalNetworkHref({q:'',jurisdiction:''},geography,networkScope?.status==='valid'?networkScope.investigation:undefined):keepInvestigation(carryEvidenceRepositoryScope(keepFacilitiesWorkspace(dashboardScopeHref({...route,q:'',jurisdiction:'',record:''},dashboardHash),facilitiesWorkspace),evidenceHash))} onClick={e=>{
                if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
                e.preventDefault();
                // Commit the cleared state before a following action can follow a stale scoped link.
                go({q:'',jurisdiction:''},true);
                // Keyboard/assistive activation removes the focused link. Return
                // to its form without summoning the mobile keyboard on pointer taps.
                if(e.detail===0&&(networkWorkspace||route.page==='organization'||route.page==='evidence'))searchInput.current?.focus();
              }}>Clear filters</a>}
            </form>;
  const compactHeading=atlasWorkspace||(!facilitiesWorkspace&&!route.record&&(['overview','products','regulation','evidence'] as Route['page'][]).includes(route.page));
  const heading=<PageHeading compact={compactHeading} kicker="STAGO PUBLIC INTELLIGENCE" title={atlasWorkspace?'Global atlas':route.page==='overview'?'Stago group intelligence':routeTitle} titleRef={workspaceTitle} focusable={atlasWorkspace||facilitiesWorkspace}
    description={atlasWorkspace?'Map public evidence, not operations or shipments.':facilitiesWorkspace?'Find documented addresses and FDA establishment records. A filed or mapped address does not prove an operating site or an activity.':route.page==='overview'?'What public records show about Stago’s products, operations and trade. Follow each finding to its source, and see what is still unknown.':questions[route.page]}>
    {!route.record&&!atlasWorkspace&&(route.page==='products'||route.page==='evidence')&&<PublicWorkspaceLinks page={route.page} enabled={enabledWorkspaces}/>}
    {!networkWorkspace&&!route.record&&!atlasWorkspace&&route.page==='products'&&<a className="atlas-view-link" href={networkEntryHref} onClick={planNetworkLinkFocus}>Open Global network</a>}
    {!facilitiesWorkspace&&!route.record&&!atlasWorkspace&&(route.page==='overview'||route.page==='organization')&&<a className="atlas-view-link" href={facilityEntryHref}>Browse facilities &amp; operations</a>}
    {release&&route.page!=='overview'&&atlasIsAvailable(route.page)&&!route.record&&!atlasWorkspace&&<a ref={workspaceEntry} className="atlas-view-link" href={atlasEntryHref}>Open geographic workspace</a>}
  </PageHeading>;
  const onMainClickCapture:React.MouseEventHandler<HTMLElement>=event=>{
    if(route.page==='evidence'&&(!repoReady||evidenceHash!==location.hash)&&event.button===0&&
      !event.metaKey&&!event.ctrlKey&&!event.altKey&&!event.shiftKey&&event.target instanceof Element){
      const anchor=event.target.closest('a[href]');
      if(anchor instanceof HTMLAnchorElement&&(!anchor.target||anchor.target==='_self')&&
        anchor.origin===location.origin&&anchor.pathname===location.pathname&&anchor.search===location.search&&
        /^#\/?evidence(?:\?|$)/.test(anchor.hash)){
        // Only the visible, user-activated repository recovery control may reset
        // while the hash has changed but the rendered Evidence scope is still stale.
        if(anchor.dataset.evidenceRepositoryReset==='explicit'&&anchor.hash==='#/evidence')return;
        event.preventDefault();event.stopPropagation();return;
      }
    }
    onFindingLink(event);
  };
  // Keep general browsing in the existing order. Exact evidence searches should
  // reach the matching supporting record before the summaries and maps.
  const hasEvidenceSearch=route.q.trim().length>0;
  const canadaLicenceView=activeInvestigation?undefined:selectCanadaLicenceCohort(route);
  const procurementReaders=!activeInvestigation&&<>
    <CanadaStagoAnalyzerAward route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <JacksonStagoAwards route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <CookCountyStagoHistory route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <UicStagoStarMax route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <EctorWindomStago route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <ChileStagoAward route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <KyjovServiceOrder route={route}/>
    <EudamedDeviceEvidence route={route}/>
    <EudamedTcoagEvidence route={route}/>
    <EudamedQuantraEvidence route={route}/>
    <EudamedStaInstruments route={route}/>
    <EudamedSupplementalEvidence route={route}/>
    <CzechProcurementCases route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <BulovkaServiceOrders route={route}/>
    <ArgentinaTcoagProcurement route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
    <TarrantQuantraPricing route={route}/>
    <CagliariStagoAward route={route}/>
    <SpainCoagulationContracts route={route}/>
    <SpainHistoricalProcurement route={route}/>
    <SpainPallarsBerga route={route}/>
  </>;
  return <ApplicationShell active={shellPage} sectionHref={sectionHref} contextTitle={shellTitle} scopeTitle={publicWorkspace?'Public research':undefined} filters={!retired&&!publicWorkspace&&!blockedNetwork&&!blockedInvestigation&&release?publishedFilters:undefined} researchWorkspaces={enabledWorkspaces} mainRef={mainNode} onMainClickCapture={onMainClickCapture} onNetworkEntry={planNetworkFocus}>
          {retired?<RetiredMarketView scope={retired}/>:publicWorkspace?<PublicWorkspacePanel workspace={publicWorkspace} title={publicWorkspaceTitle} peerEnabled={enabledWorkspaces.length>1}>{workspacePanels[publicWorkspace]}</PublicWorkspacePanel>:<>
          {networkWorkspace?<PageHeading compact kicker="STAGO PUBLIC INTELLIGENCE" title="Global knowledge graph" titleRef={networkTitle} focusable
            description="See how published Stago product, facility and source records are connected. Search by an exact identifier or name and open the evidence behind a link."/>:
            atlasWorkspace?<div className="atlas-workspace-intro">{heading}</div>:heading}
          {!blockedNetwork&&!blockedInvestigation&&problem&&<div className="notice" role="alert"><strong>The evidence release could not be loaded.</strong> No records are shown until it passes validation. <button onClick={()=>retry(attempt+1)}>Try again</button></div>}
          {!blockedNetwork&&!blockedInvestigation&&!problem&&!release&&<p role="status">Loading the documented public release…</p>}
          {blockedNetwork?<div className="notice" role="alert">This network address has unsupported or conflicting filters. No network records are shown. <a href={globalNetworkPath} onClick={planNetworkLinkFocus}>Reset network filters</a></div>:blockedInvestigation?<div className="notice" role="alert">This investigation has an unsupported or conflicting selection. No records are shown. <a href={investigationResetHref}>Reset investigation selection</a></div>:release&&<>
            {activeInvestigation&&!atlasWorkspace&&<InvestigationScopeSummary scope={activeInvestigation} clearHref={investigationControls?undefined:investigationResetHref}/>}
            {networkScope?.status==='valid'?<>
              {networkScope.geography&&<p className="notice">Atlas geography: {countryName(networkScope.geography)}. This selection is kept for maps and does not filter the network. Use Evidence jurisdiction to narrow the sources shown here.</p>}
              <ProductNetwork release={release} route={networkScope.route} investigationGraph={scopedGraph}/>
            </>:atlasWorkspace?<>{atlas}
              {investigationIndex&&<div className="atlas-workspace-investigation">
                <p><strong>Investigation filters</strong> · These selections carry to the evidence workspaces. They do not change the map or location register.</p>
                <InvestigationScopeFilters index={investigationIndex} scope={investigation} onChange={setInvestigation} clearHref={investigationResetHref}/>
                {activeInvestigation&&<InvestigationScopeSummary scope={activeInvestigation}/>}
              </div>}
              <section className="atlas-global-evidence" aria-labelledby="atlas-global-evidence-title">
                <h2 id="atlas-global-evidence-title">Published evidence filters</h2>
                <p>Search and evidence jurisdiction filter source records. Atlas geography narrows the map and its evidence table separately.</p>
              </section>
            </>:facilitiesWorkspace?<>
              {activeInvestigation&&<p className="notice"><strong>Separate establishment register.</strong> This register has its own search and country scope; no company, product or material link is inferred from an address.</p>}
              {!route.record||facilityRecord?<FdaFacilityEvidence route={route} record={facilityRecord} hrefFor={facilityHrefFor} standalone/>:<p role="status" className="notice">This facility record is unavailable in the current evidence scope. <a href={facilityHrefFor({...route,record:''})}>Clear record selection</a></p>}
            </>:<>

            {hasEvidenceSearch&&procurementReaders}
            {canadaLicenceView?.hasQuery&&<CanadaLicenceCohort route={route} result={canadaLicenceView}/>}
            {!activeInvestigation&&<QuantraProductEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<AntiXaRecallComparison route={route} release={release} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<FreeProteinSSafetyEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<SthemoDdiMSafetyEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<SthemoDdiMalaysiaRegistrationEvidence route={route}/>}
            {!activeInvestigation&&<BrazilNotificationHistory route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<MalaysiaTcoagRegistrationScope route={route}/>}
            {!activeInvestigation&&<BrazilSticHitHolder route={route}/>}
            {!activeInvestigation&&<MalaysiaSticHitScope route={route}/>}
            {!activeInvestigation&&<EuSticHitEvidence route={route}/>}
            {!activeInvestigation&&<QLabsMarketScope route={route}/>}
            {!activeInvestigation&&<QStatObstetricRegistries route={route}/>}
            {!activeInvestigation&&<TcoagFilingComparison route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<WorkcellSourceContext route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<DestinyMaxNameOverlap route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {route.page==='regulation'&&!route.record&&<RegulatoryExposureOverview release={release}
              scopedMaterials={activeInvestigation?<InvestigationMaterialEvidence release={release} scope={activeInvestigation} keepHref={keepInvestigation}/>:undefined}
              relatedWorkspaces={<PublicWorkspaceLinks page="regulation" enabled={enabledWorkspaces}/>}/>}
            {route.page==='overview'&&!route.record&&<StagoClientOverview release={release} route={route} visible={visible}
              geography={geography} atlas={atlas} networkHref={networkEntryHref} atlasHref={atlasEntryHref} atlasEntryRef={workspaceEntry}
              onNetworkEntry={planNetworkLinkFocus} investigationGraph={scopedGraph}/>}
            {route.page==='overview'&&<section className="brief" aria-label="Evidence at a glance">
              <div><p className="kicker">EVIDENCE AT A GLANCE</p><h2>What’s supported by public records?</h2><p>These counts describe the evidence in view, not Stago’s full footprint, portfolio, or trade activity.</p></div>
              <div className="metrics" role="group" aria-label="Published release counts">
                <a data-metric-id="published-findings" href={layoutLink('evidence')}><strong>{visibleMetrics.claims}</strong><span>Documented findings</span><small>Counted once per finding</small></a>
                <a data-metric-id="contributing-sources" href={layoutLink('evidence')}><strong>{visibleMetrics.sources}</strong><span>Public source records</span><small>Counted once per source</small></a>
                <a data-metric-id="published-refusal-lines" href={layoutLink('trade')}><strong>{visibleMetrics.refusalLines}</strong><span>FDA refusal lines</span><small>Not shipment or rate data</small></a>
              </div>
            </section>}
            {!activeInvestigation&&route.page==='evidence'&&<EvidenceLibraryRegister release={release} route={route} visible={visible} selectedHash={evidenceHash}/>}
            {route.page==='products'&&(activeInvestigation?<><Product360 release={release} route={route} investigationGraph={scopedGraph}/>{!route.record&&<InvestigationMaterialEvidence release={release} scope={activeInvestigation} keepHref={keepInvestigation}/>}</>:<ProductAnalytics release={release} route={route}/>)}
            {!activeInvestigation&&route.page!=='overview'&&<EnterpriseDashboard release={release} route={route} visible={visible} geography={geography}
              atlas={atlas}
              analysis={route.page==='organization'?<OrganizationAnalytics release={release} route={route} visible={visible} hrefFor={target=>dashboardRouteHref(target,geography)}/>:route.page==='products'?<><StagoListingDirectory release={release} route={route}/><MaterialEvidence release={release} route={route}/></>:undefined}
              table={route.page==='trade'?<DashboardTradeRegister release={release} route={route} geography={geography}/>:
                route.page==='evidence'?undefined:<CanonicalFindingRegister release={release} route={route} visible={visible} geography={geography}/>}/> }
            {route.page==='evidence'&&((!!route.record&&repoReady&&!repositoryScope)||(activeInvestigation&&!route.record))&&<EvidenceRepositoryScopeControls scope={repositoryScope}/>}
            {route.page==='evidence'&&<EvidenceExport release={release} route={route} visible={visible} hash={evidenceHash}/>}
            {!activeInvestigation&&executiveAnswers&&<section aria-label="Executive questions" className="questions">
              {topics.map((topic,i)=>{
                const answer=executiveAnswers[topic];
                return <a className="question" key={topic} href={layoutLink(topic)}>
                  <div className="question-top"><span>{String(i+1).padStart(2,'0')} · {sections[topic]}</span><span aria-hidden="true">↗</span></div>
                  <h2>{questions[topic]}</h2><p>{answer.summary}</p><span className="status">{answer.metric}</span>
                </a>;
              })}
            </section>}
            {(activeInvestigation||route.page==='overview')&&<CanonicalFindingRegister release={release} route={route} visible={visible} geography={geography}
              scopedRows={activeInvestigation?canonicalFindingRows(release,route,visible,geography,route.page==='evidence'?evidenceHash:'').map(row=>row.detail?{...row,detail:{...row.detail,href:keepInvestigation(row.detail.href)}}:row):undefined} exportHash={route.page==='evidence'?evidenceHash:undefined}/>}
            {activeInvestigation?<p className="notice">Independent context and archives without verified links to this selection are not included. Clear the investigation selection to browse those readers.</p>:<>
            {route.page!=='overview'&&route.page!=='evidence'&&<div className="notice">{route.page==='regulation'?'No company-specific regulatory assessments are published in this evidence release. The optional scenario tool below is separate.':release.coverage.find(c=>c.topic===route.page)?.scope}</div>}
            {route.page==='trade'&&<section className="ledger" aria-labelledby="trade-coverage"><p className="kicker">SOURCE COVERAGE · ALL PERIODS</p><h2 id="trade-coverage">What the FDA records cover</h2><ul><li><strong>Refusal archives:</strong> {release.tradeCoverage.refusalGroupsReplayed} of {release.tradeCoverage.refusalGroupsAttempted} attempted archive groups replayed. The {release.tradeCoverage.refusalMissing.join(' and ')} groups were unavailable in this run.</li><li><strong>Shipment Details:</strong> TradeIntelligence has not replayed these originals and shows no independently verified Shipment Details lines. The earlier pinned archive inventory is available in the receipt calendar below.</li></ul><p data-testid="fda-publisher-inventory-summary"><strong>Latest FDA publisher inventory ({archiveCoverageMetric.current.reviewedOn}):</strong> {archiveCoverageMetric.current.receiptMonths} of {archiveCoverageMetric.current.listedMonths} currently listed months have upstream-reported whole ZIP hashes; {archiveCoverageMetric.current.unknownMonths.length} months lack a pinned upstream whole ZIP receipt. November 2026 is newly listed, not replayed.</p><p>Search and country filters apply to findings below, not to archive availability. The evidence jurisdiction is the regulator's jurisdiction, not the shipment origin.</p><p><a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/dcbdb1ea86b13ce62050f73fd0df6f000346a908/docs/lanes/g-current-archive-receipt-reconciliation.md" target="_blank" rel="noreferrer">Review the current Shipment Details coverage audit (new tab)</a></p><p><a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/9bbfb44c5735c6523f52647215c1f96e558b1d2c/docs/lanes/g.md" target="_blank" rel="noreferrer">Review the refusal archive audit and prior Shipment Details snapshot (new tab)</a></p>
              {!route.record&&<ShipmentReceiptCalendar/>}
              <OriginalFdaRefusalArchiveAudit route={route}/>
              <FdaRollingRefusalCoverage route={route}/>
              <FdaRecoveredRefusalArchives route={route}/>
            </section>}
            {route.page==='trade'&&scopedReport&&<section className="ledger" aria-labelledby="scoped-report">
              <p className="kicker">SEPARATE COVERAGE CHECK · NOT FILTERED</p>
              <h2 id="scoped-report">FDA legacy report: two manufacturer identities checked</h2>
              <p>From January 2014 through December 2023, the FDA legacy report returned {scopedReport.linesScreened.toLocaleString('en-US')} refusal lines across {scopedReport.reconciled} reconciled France and Ireland country-month checks. Each identity was checked only within its corresponding FDA-reported manufacturer country below. Neither exact name and FEI pair matched.</p>
              <ul>{scopedReport.identities.map(i=><li key={i.fei}><strong>{countryName(i.country)}:</strong> {i.name} (FEI {i.fei}) · {i.linesScreened.toLocaleString('en-US')} source lines checked</li>)}</ul>
              <p>Both known control records were reproduced. This does not establish zero company-wide refusals, complete national coverage, shipment counts, or a refusal rate. These country reports were checked before the national ZIPs were recovered. The newer archive comparison is separate.</p>
              <a href="https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/2c5990cea0750d5f9ceccb327bebf0a314b5c895/lanes/g/refusal-gap-probe.json" target="_blank" rel="noreferrer">Inspect the pinned FDA report reconciliation (new tab)</a>
            </section>}
            {route.page==='organization'&&!route.record&&<PakistanReportedRoles route={route}/>}
            {route.page==='organization'&&!route.record&&<FrSireneEstablishments route={route}/>}
            {route.page==='organization'&&!route.record&&<UkStagoCompanyRegister route={route}/>}
            {route.page==='organization'&&!route.record&&<StagoCanadaOrganization route={route}/>}
            <QuebecStagoProcurement route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
            <FederalStagoContractHistory route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>
            {route.page==='organization'&&!route.record&&<EsBormeRegisteredOffice route={route} onNoticeNavigate={q=>go({q})}/>}
            {route.page==='organization'&&!route.record&&<OrganizationCandidateRoster route={route}/>}
            {route.page==='organization'&&!route.record&&<OrganizationStructure claims={visible} route={route} renderLink={relatedLink}/>}
            {route.page==='organization'&&(!route.record||facilityRecord)&&<FdaFacilityEvidence route={route} record={facilityRecord} closeHref={workspaceRequested?dashboardScopeHref({...route,record:''},dashboardHash):undefined}/>}
            {!hasEvidenceSearch&&procurementReaders}
            {!activeInvestigation&&<HistoricalRecallSearch route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {route.page==='products'&&!route.record&&<ProductRegisterCoverage route={route} canadaBrowse={canadaLicenceView?.hasQuery?undefined:canadaLicenceView}/>}
            {route.page==='products'&&!route.record&&<ProductPassports release={release} route={route} renderLink={relatedLink}/>}
            {route.page==='regulation'&&!route.record&&<EofInvimaLotNotices route={route}/>}
            {route.page==='regulation'&&!route.record&&<FdaRegistrationReference route={route}/>}
            {route.page==='regulation'&&!route.record&&<MhraPardGuidance route={route}/>}
            {route.page==='regulation'&&!route.record&&<MhraStagoRoleReader route={route}/>}
            {route.page==='regulation'&&!route.record&&<CaLicenceReference route={route}/>}
            {route.page==='regulation'&&<FdaRoleScreen/>}
            <TwDdiAffectedImports route={route}/>
            <TwAdditionalImportNotices route={route}/>
            <TwVwfAgCustomerStock route={route}/>
            {route.page==='trade'&&<GermanyRefusalReport/>}
            {route.page==='trade'&&<section className="evidence-panel" aria-label="Stago tariff assessment"><h2>Tariff classification needs product evidence</h2><p>No Stago product has a verified customs classification or applied duty in this release. FDA product codes and reported manufacturer locations are not HTS codes or customs origin. A product-specific assessment needs an exact product, composition or function, customs origin, destination, date and applicable legal provision.</p><a href="#/regulatory-sources">Review official regulatory and customs source coverage</a></section>}
            {route.page==='evidence'&&<><EvidenceGlossary route={route}/><PartnerLeadEvidence route={route}/></>}
            {route.page==='products'&&!route.record&&<PublicProcurementEvidence route={route}/>}
            {route.page==='products'&&!route.record&&<FdaDeNovoEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {route.page==='products'&&!route.record&&<FdaHistoricalDecisionEvidence route={route}/>}
            {!activeInvestigation&&<FdaK263879DecisionEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<StGenesiaResearchEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<ExpertCorModelEvidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<NeoplastineJuly2018Evidence route={route} href={target=>dashboardScopeHref(target,dashboardHash)}/>}
            {!activeInvestigation&&<CanadaUsHistoricalRecallEvidence route={route}/>}
            {!activeInvestigation&&<StaclotLotEvidence route={route}/>}
            <QStatDecisionSources route={route}/>
            {!activeInvestigation&&<QPlusPediatricStudies route={route}/>}
            </>}
            <section className="ledger" aria-labelledby="findings"><div className="ledger-title"><div><p className="kicker">TRACEABLE FINDINGS</p><h2 id="findings" ref={findingsHeading} tabIndex={-1}>{route.page==='evidence'?'Public evidence records':'Findings you can verify'}</h2></div><span aria-live="polite">{visible.length} {visible.length===1?'record':'records'} in view</span></div>
            {visible.length?<ul className="records">{visible.map(c=><li key={c.id}><a data-finding-opener={'finding:'+c.id} href={layoutLink(route.page,c.id)} aria-current={c.id===route.record?'true':undefined}><div><small>{c.grain} · {c.catalogueScope?catalogueLabel(c.catalogueScope):(c.jurisdiction||'No specific jurisdiction asserted')}</small><strong>{c.title}</strong></div><span>{c.originalId} ↗</span></a></li>)}</ul>:<p className="empty">{(filtering||evidenceNarrowed)?(route.page==='products'?'No standalone product records match these filters.':'No published records match these filters.'):'No evidence for this topic has been published in the pilot.'} This is not evidence of absence.</p>}
            {detail&&source&&<article key={detail.id} ref={detailNode} tabIndex={-1} className="detail" aria-labelledby="detail-title"><a className="close" href={carryAnalysisParams(layoutLink(route.page),location.hash)}>Close detail</a><p className="kicker">{detail.grain==='FDA refusal line'?'REPORTED MANUFACTURER FEI':'SOURCE RECORD'} · {detail.originalId}</p><h3 id="detail-title">{detail.title}</h3>{detail.catalogueScope?<CatalogueSourceReader claim={detail} scope={detail.catalogueScope} source={source} editionRows={catalogueFileClaims(release,source.id)} renderLink={relatedLink}/>:<><p>{detail.finding}</p><p><strong>What it does not show:</strong> {detail.limit}</p><dl>{!detail.roleProfile&&!detail.corporateProfile&&!detail.marketEvidence&&!detail.decisionScope&&!detail.insertScope&&!detail.mdallScope&&<><dt>{detail.udiScope?'Device publication date':'Record date'}</dt><dd>{detail.date??'No exact date reported'}</dd></>}{detail.corporateProfile&&<><dt>Corporate category</dt><dd>{corporateKinds[detail.corporateProfile.kind]}</dd><dt>Documented date</dt><dd>{detail.corporateProfile.date??'Not stated'}</dd>{detail.corporateProfile.through&&<><dt>Through</dt><dd>{detail.corporateProfile.through}</dd></>}</>}<dt>Evidence jurisdiction</dt><dd>{detail.jurisdiction?countryName(detail.jurisdiction):'Not asserted'}</dd><dt>Publisher</dt><dd>{source.publisher}</dd><dt>Source location</dt><dd>{detail.locator}</dd><dt>Reviewed / retrieved</dt><dd>{source.retrievedAt}</dd><dt>Source access</dt><dd>{source.accessMethod==='official-index'?'Official indexed record; direct-file download not verified':source.accessMethod==='original-bytes'?'Original bytes checked and hashed':'First-party record; no original byte hash in this release'}</dd></dl><a href={source.url} target="_blank" rel="noreferrer">Open original source (new tab)</a></>}{detail.marketEvidence&&<MarketEvidenceDetails claim={detail} source={source}/>}
            {detail.grain==='FDA refusal line'&&<RefusalChargeEvidence claim={detail} source={source}/>}
            {detail.insertScope&&<VnEquipmentInsert claim={detail}/>}
            {detail.mdallScope&&<MdallCanonicalDetail scope={detail.mdallScope}/>}
            {detail.decisionScope&&<DecisionEvidence claim={detail} source={source} route={route}/>}
            {route.page==='organization'&&detail.id==='org-tcoag-ie'&&<TcoagCroHistory route={route} claim={detail} source={source}/>}
            {route.page==='organization'&&detail.id==='org-tcoag-de'&&<LemgoGleifReporting route={route} claim={detail} source={source}/>}
            {route.page==='organization'&&detail.id==='org-hemosonics'&&<HemoSonicsCompletion route={route} claim={detail} source={source}/>}
            {detail.udiScope&&<section className="catalogue-reader" aria-labelledby="udi-record-title">
              <h4 id="udi-record-title">AccessGUDID device identity</h4>
              <dl><dt>Primary device identifier (DI)</dt><dd>{detail.originalId}</dd><dt>Brand</dt><dd>{detail.udiScope.brand}</dd>
                <dt>Catalogue number in this record</dt><dd>{detail.udiScope.catalogNumber??'Not supplied in this record'}</dd><dt>Version or model</dt><dd>{detail.udiScope.model}</dd>
                <dt>Labeler name as reported</dt><dd>{detail.udiScope.labeler}</dd><dt>DI issuing agency</dt><dd>{detail.udiScope.issuingAgency}</dd>
                <dt>Public record key</dt><dd>{detail.udiScope.publicRecordKey}</dd><dt>Public version date</dt><dd>{detail.udiScope.publicVersionDate}</dd>
                {detail.udiScope.publicVersionNumber!==undefined&&<><dt>Public version number</dt><dd>{detail.udiScope.publicVersionNumber}</dd></>}
                <dt>Original capture SHA-256</dt><dd><code>{source.sha256}</code></dd>
              </dl>
              <p>{detail.udiScope.catalogNumber===null
                ?'The version/model field is not a catalogue reference. This record does not establish a match to another product, variant or market.'
                :'A catalogue number can identify multiple DI records. These are not duplicated or combined across models.'}</p>
              <p>Uses public NLM (NIH/HHS) AccessGUDID data. NLM is not responsible for, and does not endorse, this application. <a href="https://accessgudid.nlm.nih.gov/terms" target="_blank" rel="noreferrer">AccessGUDID reuse terms (new tab)</a></p>
              {route.page==='products'&&isCoagOneServerRecord(detail.id)&&<CoagOneCatalogueComparison/>}
            </section>}{detail.udiScope&&detail.udiScope.catalogNumber!==null&&<UdiLabelerScreen/>}{detail.roleProfile&&<FunctionalRoleDetails claim={detail} affiliationLink={affiliation?relatedLink(affiliation):undefined} asOf={release.asOf}/>}
            {site&&<div><h4>Documented manufacturing site</h4><p>{site.finding}</p>{relatedLink(site)}</div>}{detail.relatedKey&&<div><h4>{detail.udiScope?'Same catalogue number in AccessGUDID':'Same catalogue reference'}: {detail.relatedKey}</h4><ul>{release.claims.filter(c=>c.relatedKey===detail.relatedKey&&c.id!==detail.id&&(!detail.udiScope||!!c.udiScope)).map(c=><li key={c.id}>{relatedLink(c)}</li>)}</ul><p>Related records preserve your filters when they match. Links marked outside your filters switch to the relevant reference and scope.</p></div>}</article>}
            {route.record&&!detail&&!facilityRecord&&<div role="status" className="notice">This evidence record is unavailable in the current view. <a href={layoutLink(route.page)}>Clear record selection</a></div>}
            </section>

            {route.page==='evidence'&&!filtering&&!route.record&&<SdsIndexCoverage/>}
            {route.page==='evidence'&&<section className="ledger" aria-labelledby="source-coverage"><div className="ledger-title"><div><p className="kicker">SOURCE REGISTER</p><h2 id="source-coverage">Public sources in view</h2></div><span>{visibleMetrics.sources} {visibleMetrics.sources===1?'source':'sources'}</span></div>{sourceRecords.length?<ul className="records">{sourceRecords.map(s=>{
              const records=recordsBySource.get(s.id)!;
              return <li key={s.id}><a data-finding-opener={'source:'+s.id} href={layoutLink('evidence',records[0].id)} aria-label={records[0].catalogueScope?s.title+' · Read REF '+records[0].relatedKey+' in app':undefined}><div><small>{s.publisher} · {s.accessMethod==='original-bytes'?'Original bytes verified':s.accessMethod==='official-index'?'Official indexed record':'First-party record'}</small><strong>{s.title}</strong></div><span>{records.length} {records.length===1?'finding':'findings'} ↗</span></a></li>;
            })}</ul>:<p className="empty">No public sources match these filters.</p>}</section>}
            </>}
            <footer>Release {release.releaseId} <span>·</span> Evidence through {release.asOf} <span>·</span> <a href={layoutLink('evidence')}>Evidence and definitions</a></footer>
          </>}
          </>}
  </ApplicationShell>;
}
createRoot(document.getElementById('root')!).render(<App workspacePanels={{'regulatory-sources':<RegulatorySourceRegister/>,
  'material-assessment':<MaterialAssessmentWorkspace/>}}/>);
