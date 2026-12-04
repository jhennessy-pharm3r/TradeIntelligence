import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,posix,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import ts from 'typescript';

const root=fileURLToPath(new URL('..',import.meta.url));
const code=/\.(?:[cm]?[jt]s|[jt]sx)$/;
const asset=/\.(?:json|jsonl|csv|tsv|parquet|geojson|gz|zip|svg|png|webp|jpe?g|woff2?|pdf|txt|xml|yaml|yml)$/i;
const routeRoots={
  '#/overview':['src/EnterpriseDashboard.tsx','src/ExecutiveCoverage.tsx','src/atlas/GeographicAtlas.tsx','src/analytics/EvidenceLibraryRegister.tsx'],
  '#/organization':['src/OrganizationAnalytics.tsx','src/FdaFacilityEvidence.tsx','src/OrganizationStructure.tsx','src/OrganizationCandidateRoster.tsx','src/PakistanReportedRoles.tsx','src/FrSireneEstablishments.tsx','src/UkStagoCompanyRegister.tsx','src/StagoCanadaOrganization.tsx','src/EsBormeRegisteredOffice.tsx','src/atlas/GeographicAtlas.tsx'],
  '#/products':['src/ProductAnalytics.tsx','src/StagoListingDirectory.tsx','src/MaterialEvidence.tsx','src/ProductPassports.tsx','src/ProductRegisterCoverage.tsx','src/SdsIndexCoverage.tsx','src/FdaDeNovoEvidence.tsx','src/FdaHistoricalDecisionEvidence.tsx','src/PublicProcurementEvidence.tsx'],
  '#/trade':['src/DashboardTradeRegister.tsx','src/ShipmentReceiptCalendar.tsx','src/OriginalFdaRefusalArchiveAudit.tsx','src/GermanyRefusalReport.tsx','src/Ft900MarketContext.tsx','src/analytics/EurostatEquipmentContext.tsx','src/analytics/CimtEquipmentContext.tsx','src/atlas/GeographicAtlas.tsx'],
  '#/partners':['src/OrganizationStructure.tsx','src/analytics/EvidenceLibraryRegister.tsx','src/PartnerLeadEvidence.tsx'],
  '#/regulation':['src/RegulatoryExposureOverview.tsx','src/FdaRoleScreen.tsx','src/EofInvimaLotNotices.tsx','src/FdaRegistrationReference.tsx','src/MhraPardGuidance.tsx','src/CaLicenceReference.tsx'],
  '#/evidence':['src/analytics/EvidenceLibraryRegister.tsx','src/EvidenceExport.tsx','src/EvidenceGlossary.tsx','src/PartnerLeadEvidence.tsx'],
  '#/market':['src/RetiredMarketView.tsx'],
  '#/market?view=companies':['src/RetiredMarketView.tsx'],
  '#/market?view=products':['src/RetiredMarketView.tsx'],
  '#/market?view=records':['src/RetiredMarketView.tsx'],
  '#/market?view=atlas':['src/RetiredMarketView.tsx'],
  '#/market?view=registry':['src/RetiredMarketView.tsx'],
  '#/market?view=sources':['src/RetiredMarketView.tsx'],
  '#/tariffs':['src/market/TariffCatalogue.tsx'],
  '#/tariff-reference':['src/TradeReference.tsx'],
  '#/material-assessment':['src/material-assessment/MaterialAssessmentWorkspace.tsx'],
  '#/regulatory-sources':['src/RegulatorySourceRegister.tsx'],
  '#/organization?at-atlas-view=workspace':['src/atlas/GeographicAtlas.tsx'],
};
const publicProjections=[
  {path:'public/data/release.json',producer:'scripts/build-integrated-pilot.mjs',consumers:['src/main.tsx'],scope:'canonical public claims and source records'},
];
const retiredPublicProjections=[
  {path:'public/data/market-index.json',producer:'scripts/build-market-data.mjs',consumers:['src/market/MarketIntelligence.tsx'],scope:'market index'},
  ...['2026-08','2026-09','2026-10'].map(m=>({path:'public/data/market-'+m+'.json',producer:'scripts/build-market-data.mjs',consumers:['src/market/MarketIntelligence.tsx'],scope:'one pinned market archive shard'})),
  {path:'public/data/market-ndc-index.json',producer:'scripts/build-registry-data.mjs',consumers:['src/market/MarketRegistry.tsx'],scope:'NDC name-match candidate registry'},
];
const sharedRoots=['src/main.tsx','src/ApplicationShell.tsx','src/model.ts','src/EnterpriseDashboard.tsx'];
const uniq=a=>[...new Set(a)].sort();
const hash=b=>createHash('sha256').update(b).digest('hex');

export function buildRuntimeInventory(directory=root){
  const tracked=execFileSync('git',['ls-files','-z'],{cwd:directory,maxBuffer:16*1024*1024}).toString().split('\0').filter(Boolean).sort();
  const known=new Set(tracked),edges=new Map(),dynamicSites=[];
  const present=p=>known.has(p)&&existsSync(join(directory,p));
  function local(from,spec){
    const raw=spec.split(/[?#]/,1)[0];
    if(!raw.startsWith('.'))return null;
    const target=posix.normalize(posix.join(posix.dirname(from),raw));
    const options=[target,...['.ts','.tsx','.js','.jsx','.mjs','.mts','.json','.css'].map(ext=>target+ext),
      ...['/index.ts','/index.tsx','/index.js','/index.mjs'].map(ext=>target+ext)];
    if(raw.endsWith('.js'))options.push(target.slice(0,-3)+'.ts',target.slice(0,-3)+'.tsx');
    if(raw.endsWith('.mjs'))options.push(target.slice(0,-4)+'.mts');
    return options.find(present)??null;
  }
  function scan(from){
    if(edges.has(from))return edges.get(from);
    const result=[];edges.set(from,result);
    if(!code.test(from))return result;
    const source=ts.createSourceFile(from,readFileSync(join(directory,from),'utf8'),ts.ScriptTarget.Latest,true);
    const add=(literal,kind,typeOnly=false)=>{
      if(typeof literal!=='string')return;
      const relative=literal.startsWith('.');
      result.push({specifier:literal,kind,typeOnly,target:relative?local(from,literal):null,
        status:relative?(local(from,literal)?'resolved':'unresolved-local'):'external'});
    };
    function walk(node){
      if(ts.isImportDeclaration(node)&&ts.isStringLiteralLike(node.moduleSpecifier)){
        const clause=node.importClause,bindings=clause?.namedBindings;
        const typeOnly=!!clause?.isTypeOnly||!!(clause&&!clause.name&&bindings&&ts.isNamedImports(bindings)&&bindings.elements.length&&bindings.elements.every(e=>e.isTypeOnly));
        add(node.moduleSpecifier.text,'import',typeOnly);
      }else if(ts.isExportDeclaration(node)&&node.moduleSpecifier&&ts.isStringLiteralLike(node.moduleSpecifier)){
        add(node.moduleSpecifier.text,'export',node.isTypeOnly);
      }else if(ts.isCallExpression(node)&&node.expression.kind===ts.SyntaxKind.ImportKeyword){
        if(node.arguments.length&&ts.isStringLiteralLike(node.arguments[0]))add(node.arguments[0].text,'dynamic-import');
        else dynamicSites.push({path:from,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,kind:'computed-dynamic-import'});
      }else if(ts.isNewExpression(node)&&node.expression.getText(source)==='URL'&&node.arguments?.length===2&&node.arguments[1].getText(source)==='import.meta.url'){
        if(ts.isStringLiteralLike(node.arguments[0]))add(node.arguments[0].text,'asset-url');
        else dynamicSites.push({path:from,line:source.getLineAndCharacterOfPosition(node.getStart(source)).line+1,kind:'computed-asset-url'});
      }
      ts.forEachChild(node,walk);
    }
    walk(source);return result;
  }
  function closure(roots){
    const seen=new Set(),queue=[...roots];
    while(queue.length){const p=queue.pop();if(seen.has(p))continue;assert(present(p),'Inventory root or dependency missing: '+p);seen.add(p);
      for(const e of scan(p))if(e.target&&!e.typeOnly)queue.push(e.target);}
    return [...seen].sort();
  }
  const runtime=closure(['src/main.tsx']);
  const runtimeSet=new Set(runtime);
  const routeInputs=Object.fromEntries(Object.entries(routeRoots).map(([r,roots])=>[r,{roots,reachable:closure(roots)}]));
  // Inspect remaining tracked source modules to account for detached code; do not
  // claim that reachability alone certifies actual semantic data ownership.
  for(const p of tracked)if(p.startsWith('src/')&&code.test(p))scan(p);
  const reverse=new Map();
  for(const [p,items] of edges)for(const e of items)if(e.target&&!e.typeOnly){if(!reverse.has(e.target))reverse.set(e.target,[]);reverse.get(e.target).push(p);}
  const inputFiles=tracked.filter(p=>/^(?:src\/|lanes\/|public\/data\/)/.test(p)&&asset.test(p));
  const inputs=inputFiles.map(path=>{
    const b=readFileSync(join(directory,path));
    const routes=Object.entries(routeInputs).filter(([,v])=>v.reachable.includes(path)).map(([r])=>r);
    return {path,bytes:b.length,sha256:hash(b),directConsumers:uniq(reverse.get(path)??[]),reachableFromMain:runtimeSet.has(path),
      candidateRouteConsumers:routes,disposition:runtimeSet.has(path)?'static-runtime-input-needs-semantic-grain-review':publicProjections.some(x=>x.path===path)?'public-projection-needs-semantic-grain-review':'not-static-runtime-reachable-needs-disposition'};
  });
  const unresolved=[...edges].flatMap(([path,items])=>items.filter(x=>x.status==='unresolved-local'&&!x.typeOnly).map(x=>({path,specifier:x.specifier,kind:x.kind,reachableFromMain:runtimeSet.has(path)})));
  const modules=[...edges].sort(([a],[b])=>a.localeCompare(b)).map(([path,imports])=>({path,reachableFromMain:runtimeSet.has(path),imports}));
  const generated=publicProjections.map(p=>({...p,tracked:known.has(p.path),producerTracked:known.has(p.producer),consumerFilesTracked:p.consumers.every(present)}));
  return {schemaVersion:1,scope:'Tracked source dependency inventory; conservative static route roots, not proof of actual per-route loading, ownership, source-row disposition or rights. Computed/network inputs require manual review.',
    entrypoint:'src/main.tsx',sharedRoots,routeInputs,trackedSourceFiles:tracked.filter(p=>p.startsWith('src/')),
    runtimeReachable:runtime,modules,inputs,publicProjections:generated,retiredPublicProjections:retiredPublicProjections.map(p=>({...p,tracked:known.has(p.path),producerTracked:known.has(p.producer),consumerFilesTracked:p.consumers.every(present),disposition:'out-of-scope research; excluded from public staging'})),unresolved,dynamicSites:dynamicSites.sort((a,b)=>a.path.localeCompare(b.path)||a.line-b.line),
    counts:{routeVariants:Object.keys(routeInputs).length,trackedInputs:inputs.length,staticRuntimeInputs:inputs.filter(x=>x.reachableFromMain).length,
      trackedSourceFiles:tracked.filter(p=>p.startsWith('src/')).length,runtimeReachable:runtime.length,modules:modules.length,
      unresolvedRuntimeImports:unresolved.filter(x=>x.reachableFromMain).length,publicProjections:generated.length}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const inventory=buildRuntimeInventory();
  const i=process.argv.indexOf('--output');
  if(i>=0){assert(process.argv[i+1],'Missing output path');const out=resolve(process.argv[i+1]);mkdirSync(dirname(out),{recursive:true});writeFileSync(out,JSON.stringify(inventory,null,2)+'\n');}
  console.log('C00 RUNTIME INPUT INVENTORY '+JSON.stringify(inventory.counts));
  if(inventory.unresolved.some(x=>x.reachableFromMain&&x.kind!=='asset-url'))throw Error('Unresolved static runtime module reference: '+JSON.stringify(inventory.unresolved.filter(x=>x.reachableFromMain)));
}
