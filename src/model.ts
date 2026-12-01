export const topics = ['organization','products','trade','partners','regulation','evidence'] as const;
export type Topic = typeof topics[number];
export type Route = { page: 'overview' | Topic; q: string; jurisdiction: string; record: string };
export type Source = { id: string; title: string; publisher: string; url: string; retrievedAt: string; sha256: string; rights: 'link-only' };
export type Claim = { id: string; title: string; topic: Exclude<Topic,'evidence'>; jurisdiction: string; date: string; status: 'documented'; grain: string; finding: string; limit: string; sourceId: string; locator: string; originalId: string };
export type Coverage = { topic: Exclude<Topic,'evidence'>; status: 'pilot' | 'not_assessed'; scope: string };
export type Release = { schemaVersion: '0.1'; releaseId: string; organizationId: string; asOf: string; sources: Source[]; claims: Claim[]; coverage: Coverage[]; receipt: { downloaded: number; parsed: number; rejected: number; published: number; command: string } };
const safeHttps = (u: unknown) => typeof u === 'string' && /^https:\/\//.test(u) && (()=>{try {const x=new URL(u);return !x.username&&!x.password&&!!x.hostname;}catch{return false;}})();
const date = (v: unknown) => typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const filled = (...values: unknown[]) => values.every(v=>typeof v==='string'&&v.trim().length>0);
const onlyKeys = (v: object, keys: string[]) => Object.keys(v).every(k => keys.includes(k));
const pilotSources = new Map([['fda-k852848','https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K852848']]);
const slug = (s: unknown) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(s);
export function validateRelease(value: unknown): Release {
  if (!value || typeof value !== 'object') throw Error('Missing public release');
  const r=value as Release;
  if (!onlyKeys(r,['schemaVersion','releaseId','organizationId','asOf','claims','sources','coverage','receipt'])) throw Error('Unexpected fields in public release');
  if(r.schemaVersion!=='0.1'||!slug(r.releaseId)||!slug(r.organizationId)||!date(r.asOf)||!Array.isArray(r.claims)||!Array.isArray(r.sources)||!Array.isArray(r.coverage)||!r.receipt) throw Error('Unsupported or incomplete public release');
  const sourceIds=new Set(r.sources.map(s=>s.id));
  if(sourceIds.size!==r.sources.length||r.sources.some(s=>!onlyKeys(s,['id','title','publisher','url','retrievedAt','sha256','rights'])||pilotSources.get(s.id)!==s.url||!slug(s.id)||!filled(s.title,s.publisher)||!safeHttps(s.url)||s.rights!=='link-only'||!/^[0-9a-f]{64}$/.test(s.sha256)||!Number.isFinite(Date.parse(s.retrievedAt))||s.retrievedAt.slice(0,10)>r.asOf)) throw Error('Invalid or duplicate public source');
  if(new Set(r.claims.map(c=>c.id)).size!==r.claims.length||r.claims.some(c=>!onlyKeys(c,['id','title','topic','jurisdiction','date','status','grain','finding','limit','sourceId','locator','originalId'])||!slug(c.id)||!sourceIds.has(c.sourceId)||c.status!=='documented'||!date(c.date)||c.date>r.asOf||!['organization','products','trade','partners','regulation'].includes(c.topic)||!(/^[A-Z]{2}$/.test(c.jurisdiction))||!filled(c.title,c.grain,c.finding,c.limit,c.locator,c.originalId))) throw Error('Invalid, duplicate or unsupported claim');
  const coverage=r.coverage;
  if(coverage.length!==5||topics.slice(0,5).some(t=>coverage.filter(c=>c.topic===t).length!==1)||coverage.some(c=>!onlyKeys(c,['topic','status','scope'])||!filled(c.scope)||!['pilot','not_assessed'].includes(c.status)||((c.status==='pilot')!==r.claims.some(x=>x.topic===c.topic)))) throw Error('Invalid coverage ledger');
  const x=r.receipt;
  if(!onlyKeys(x,['downloaded','parsed','rejected','published','command'])||![x.downloaded,x.parsed,x.rejected,x.published].every(n=>Number.isSafeInteger(n)&&n>=0)||x.downloaded!==r.sources.length||x.parsed!==x.rejected+x.published||x.published!==r.claims.length||!filled(x.command)) throw Error('Release counts do not reconcile');
  return r;
}
export function parseRoute(hash: string): Route {
  const [raw, query] = hash.replace(/^#\/?/,'').split('?',2);
  const p = new URLSearchParams(query);
  const page = topics.includes(raw as Topic) ? raw as Topic : 'overview';
  const jurisdiction = p.get('country') || '';
  const record = p.get('record') || '';
  return {page,q:(p.get('q')||'').trim().slice(0,160),jurisdiction:/^[A-Z]{2}$/.test(jurisdiction)?jurisdiction:'',record:slug(record)?record:''};
}
export function routeHref(r: Route): string {
  const p=new URLSearchParams();
  if(r.q.trim())p.set('q',r.q.trim());
  if(r.jurisdiction)p.set('country',r.jurisdiction);
  if(r.record)p.set('record',r.record);
  return '#/'+r.page+(p.size?'?'+p:'');
}
export function selectClaims(r: Release, route: Route): Claim[] {
  const q=route.q.toLowerCase();
  return r.claims.filter(c=>(route.page==='overview'||route.page==='evidence'||route.page===c.topic)&&(!route.jurisdiction||route.jurisdiction===c.jurisdiction)&&(!q || [c.title,c.finding,c.originalId,c.grain].some(s=>s.toLowerCase().includes(q))));
}
