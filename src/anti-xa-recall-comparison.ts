import type {Release, Route} from './model.ts';
import reviewed from '../lanes/c-g-fda-recall/recall-runtime.json' with {type:'json'};

export const antiXaSources={
  ca:{
    id:'RA-77769',url:'https://recalls-rappels.canada.ca/en/alert-recall/sta-liquid-anti-xa',
    start:'2025-07-21',posted:'2025-07-25',updated:'2025-07-31',
    sha256:'75df3620caaff07100a73d12c61ad9466bb98b23bcf6677347eaf7e8aa188d9c'
  },
  us:{
    id:'97287',url:'https://api.fda.gov/device/recall.json?search=res_event_number%3A%2297287%22&limit=20',
    sha256:'aa4397adcee89d54c340ea9e079188aa819813f4aece15cb6a7d0ce991e0af6e',vintage:'2026-12-05'
  }
} as const;
const deviceId='03607450581041';
const rows=[
  {name:'STA Liquid Anti-Xa 4',ref:'00311US',cdrh:'215096',match:'direct'},
  {name:'STA Liquid Anti-Xa 8',ref:'00322US',cdrh:'215097',match:'direct'},
  {name:'STA Fibrinogen 5',ref:'00674',cdrh:'215098',match:'direct'},
  {name:'STA Satellite',ref:'58104',cdrh:'215095',match:'device-id'},
  {name:'STA Satellite Max',ref:'59004',cdrh:null,match:'canada'}
] as const;
const knownQueries=new Set(['ra-77769','97287','sta liquid anti-xa','sta - liquid anti-xa','sta – liquid anti-xa']);
const recallDetail='https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfres/res.cfm?id=';
export const antiXaComparisonRoute=(jurisdiction=''):Route=>({page:'regulation',q:'RA-77769',jurisdiction,record:''});

export function antiXaRecallComparison(route:Route,release:Pick<Release,'claims'|'sources'>){
  if(route.record||!['products','regulation'].includes(route.page)||!['','CA','US'].includes(route.jurisdiction))return;
  const q=route.q.trim().toLowerCase();
  const all=knownQueries.has(q);
  const selected=rows.filter(r=>all||r.ref.toLowerCase()===q);
  if(!selected.length)return;
  const event=reviewed.records.filter(r=>r.eventId===antiXaSources.us.id);
  if(event.length!==4||!rows.every(row=>!row.cdrh||event.filter(r=>r.cfresId===row.cdrh).length===1)
    ||event.some(r=>r.fei!=='2245451'||r.initiated!=='2025-07-21'||r.posted!=='2025-08-28'))return;
  const bridgeId='gudid-'+deviceId;
  const identity=release.claims.find(c=>c.id===bridgeId&&c.sourceId===bridgeId&&c.originalId===deviceId&&c.jurisdiction==='US'
    &&c.udiScope?.brand==='STA Satellite®'&&c.udiScope.model==='58104'&&c.udiScope.catalogNumber===null);
  const witness=identity&&release.sources.find(s=>s.id===identity.sourceId&&s.url==='https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+deviceId&&s.accessMethod==='original-bytes'
    &&s.sha256==='ac09dab13b6210f21345d9421d2e31300249d9fba075d57ee62fceb81dcb5761');
  const showCa=route.jurisdiction!=='US';
  const showUs=route.jurisdiction!=='CA';
  if(showUs&&!witness&&selected.some(row=>row.match==='device-id'))return;
  const display=selected.flatMap(row=>{
    const fromEvent=event.find(r=>r.cfresId===row.cdrh);
    if(!showCa&&!fromEvent)return [];
    return [{ref:row.ref,name:row.name,match:row.match,us:showUs&&fromEvent?{...fromEvent,url:recallDetail+fromEvent.cfresId}:null}];
  });
  if(!display.length)return;
  return {showCa,showUs,rows:display,usInitiated:event[0].initiated,usPosted:event[0].posted,
    identity:showUs&&witness?{url:'https://accessgudid.nlm.nih.gov/devices/'+deviceId,deviceId}:null};
}
