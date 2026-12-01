// Replays the public evidence/logic inventory of two pinned ImportDemo entry points.
// This audit does not rehost any upstream rows, documents, or implementation.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const upstreamCommit='d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf';
const upstreamRepo='https://github.com/jhennessy-pharm3r/ImportDemo';
const publicUrl='https://jhennessy-pharm3r.github.io/ImportDemo/';
const documents=['stago.html','regulated-materials.html'];
const group={
  'identity':['facility_registry','corporate_history','stago_historical_fei_review','stago_candidate_registry_review','stago_regulatory_site_evidence','facility_candidate_feis'],
  'products':['verified_510k_examples','510k','registrationlisting','product_index','product_master','stago_catalogue_history','catalogue'],
  'events':['recall','enforcement'],
  'documents':['index','stago_product_material_evidence','stago_historical_fda_composition','stago_recent_fda_composition','stago_fda_family_material_evidence'],
  'screening':['materials_reference','regulatory_rules','refusal_charge_reference'],
  'sources':['source_registry','source_expansion_status'],
  'trade':['2016-01','2026-10','stago_import_lines','stago_fda_code_crosswalk','coverage','normalized','public_evidence'],
  'tariff':['hts_reference','hts_normalized_history'],
  'geography':['countries_110m'],
};
const scope={
  'data/stago/facility_registry.json':['facilities'],
  'data/stago/corporate_history.json':['events'],
  'data/stago/regulatory/product_index.json':['registered_products','direct_510k'],
  'data/stago/catalogues/product_master.json':['products'],
  'data/regulated/stago_catalogue_history.json':['records'],
  'data/stago/sds/index.json':['records'],
  'data/stago/udi/catalogue.json':['records'],
  'data/stago/historical/coverage.json':['required_periods','verified_months','missing_or_failed_months','whole_zip_sha256_months'],
  'data/regulated/stago_import_lines.json':['confirmed','review'],
  'data/regulated/stago_fda_code_crosswalk.json':['links'],
  'data/regulated/hts_normalized_history.json':['releases'],
  'data/regulated/materials_reference.json':['materials'],
  'data/regulated/source_registry.json':['sources'],
  'data/regulated/source_expansion_status.json':['sources'],
  'data/regulated/stago_product_material_evidence.json':['evidence'],
  'data/regulated/stago_recent_fda_composition.json':['direct_composition','assay_analytes_not_ingredients'],
  'data/regulated/stago_historical_fda_composition.json':['direct_composition'],
  'data/regulated/stago_fda_family_material_evidence.json':['records'],
  'data/geo/countries_110m.geojson':['features'],
};
const supporting=[
  'data/stago/archive_availability.json','data/stago/catalogues/manifest.json','data/stago/facility_candidate_feis.json','data/stago/fda_documents/manifest.json','data/stago/importer_relationships/candidate_fei_reconciliation.json','data/stago/sds/manifest.json','data/stago/udi/manifest.json','data/regulated/stago_import_audit.json',
  'docs/REGULATED_MATERIALS_ARCHITECTURE.md','docs/STAGO_FINAL_GATE_EVIDENCE.md','docs/STAGO_PRODUCTION_READINESS_CHECKPOINT.md',
  'scripts/audit_stago_final_sources.py','scripts/build_stago_historical.py','scripts/normalize_stago_hts_history.py','scripts/publish_stago_history.py','scripts/test_regulated_relationships.cjs','scripts/verify_regulated_browser.mjs','scripts/verify_regulated_live.py','scripts/verify_regulated_materials.py',
  'reports/regulated/final-source-gate-audit.json','reports/regulated/hts-normalized-history-audit.json','reports/regulated/legacy-refusal-candidate-audit.json',
];
const occurrences=(s,re)=>[...s.matchAll(re)].map(m=>m[1]);
const dataLiteral=/["'](data\/[\w/.-]+\.(?:geo)?json)["']/g;
const localJs=/<script\b[^>]*\bsrc="([\w/.-]+\.js)"/g;
const localCss=/<link\b[^>]*\bhref="([\w/.-]+\.css)"/g;
const artifact=(read,path,extra={})=>{
  const bytes=read(path);return {path,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),...extra};
};
const section=(path)=>{
  const base=path.split('/').pop().replace(/\.(?:geo)?json$/,'');
  const kind=Object.keys(group).find(k=>group[k].includes(base));
  if(!kind)throw Error('Unclassified dependency: '+path);
  return kind;
};
const data=(read,path)=>{
  const obj=JSON.parse(read(path));const suggested=scope[path]??(Array.isArray(obj?.records)?['records']:[]);
  const counts=Object.fromEntries(suggested.map(k=>{
    if(!Array.isArray(obj[k]))throw Error(path+' cannot count '+k);
    return [k,obj[k].length];
  }));
  return artifact(read,path,{evidenceLane:section(path),upstreamCounts:counts});
};
export function audit(repo){
  const git=(...args)=>execFileSync('git',['-C',repo,...args],{maxBuffer:32*1024*1024});
  if(git('rev-parse',upstreamCommit).toString().trim()!==upstreamCommit)throw Error('Wrong pinned source commit');
  const cache=new Map();
  const read=path=>{if(!cache.has(path))cache.set(path,git('show',upstreamCommit+':'+path));return cache.get(path);};
  const entryPoints=documents.map(path=>{
    const html=read(path).toString();
    const scripts=occurrences(html,localJs);
    const styles=occurrences(html,localCss);
    const links=occurrences(html, /href="(data\/[\w/.-]+\.(?:geo)?json)"/g);
    const inline=html.split('<script>').slice(1).join('').split('</script>')[0];
    const files=path==='stago.html'?occurrences(inline,dataLiteral):[];
    if(path==='stago.html'){
      // The Stago page builds four optional FDA filenames dynamically.
      const filenames=/const more=await Promise\.all\(\[(.*?)\]\.map\(getOptional\)\);/.exec(html)?.[1];
      if(!filenames||!html.includes('fetch("data/stago/published/"+name+".json")'))throw Error('Unresolved dynamic Stago sources');
      files.push(...JSON.parse('['+filenames+']').map(x=>'data/stago/published/'+x+'.json'));
      if(files.length!==9)throw Error('Stago runtime inventory requires explicit review: '+files.join(','));
    }else{
      if(!scripts.includes('regulated-materials.js')||!scripts.includes('regulated-relationships.js'))throw Error('Regulated entry scripts changed');
      for(const script of scripts.filter(p=>!p.startsWith('vendor/')))files.push(...occurrences(read(script).toString(),dataLiteral));
      if(files.length!==31)throw Error('Regulated runtime inventory requires explicit review: '+files.join(','));
    }
    if(new Set(files).size!==files.length)throw Error('Duplicate data dependency for '+path);
    return {url:publicUrl+path,html:artifact(read,path),logic:scripts.map(p=>artifact(read,p)),styles:styles.map(p=>artifact(read,p)),data:files.sort().map(p=>data(read,p)),linkedData:links.sort().map(p=>data(read,p))};
  });
  const unique=new Set(entryPoints.flatMap(e=>e.data.map(d=>d.path)));
  return {schemaVersion:1,scope:'Pinned runtime data and assets plus selected supporting provenance. Not TradeIntelligence ingestion or live row counts.',upstreamRepo,upstreamCommit,runtimeDataAssets:unique.size,entryPoints,supportingArtifacts:supporting.map(p=>artifact(read,p))};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [, , repo, output='docs/parity/importdemo-runtime-lock.json', flag]=process.argv;
  if(!repo || (flag && flag!=='--check'))throw Error('Usage: node scripts/audit-importdemo-parity.mjs <ImportDemo checkout> [manifest path] [--check]');
  const text=JSON.stringify(audit(repo),null,2)+'\n';
  if(flag==='--check'){if(readFileSync(output,'utf8')!==text)throw Error('Parity lock differs from pinned source');}
  else writeFileSync(output,text);
  console.log('Verified pinned Stago and regulated-materials runtime dependency inventory.');
}
