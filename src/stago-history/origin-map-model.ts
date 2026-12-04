import labels from '../atlas/natural-earth-labels.runtime.json' with {type:'json'};
export type OriginPosition=[longitude:number,latitude:number];
export type ReportedOriginLink={origin:string;segments:OriginPosition[][]};
export type ReportedOriginContext={links:ReportedOriginLink[];reportingAnchor:OriginPosition};
const labelNames:Readonly<Record<string,string>>={US:'United States of America',FR:'France',IE:'Ireland',DE:'Germany',CN:'China',NL:'Netherlands',TW:'Taiwan',IT:'Italy',SK:'Slovakia'};
const anchor=(code:string):OriginPosition|undefined=>{
 const name=Object.hasOwn(labelNames,code)?labelNames[code]:undefined;
 const row=name?labels.countries.find(r=>r[0]===name):undefined;
 return row&&typeof row[1]==='number'&&typeof row[2]==='number'?[row[2],row[1]]:undefined;
};
/** Schematic connection between existing country-label anchors, never a transport path.
 * Split at the antimeridian rather than drawing a spurious line across the whole map. */
export function schematicOriginSegments(from:OriginPosition,to:OriginPosition):OriginPosition[][]{
 let delta=to[0]-from[0];if(delta>180)delta-=360;if(delta< -180)delta+=360;
 const wrap=(v:number)=>v>180?v-360:v< -180?v+360:v;
 const bend=Math.min(12,Math.abs(delta)/10),segments:OriginPosition[][]=[[from]];
 let previous=from;
 for(let i=1;i<=24;i++){
  const t=i/24,lon=wrap(from[0]+delta*t),lat=from[1]+(to[1]-from[1])*t+bend*Math.sin(Math.PI*t);
  const next:OriginPosition=i===24?to:[lon,lat];
  if(Math.abs(next[0]-previous[0])>180){
   const boundary=previous[0]>=0?180:-180,unwrapped=next[0]+(boundary>0?360:-360);
   const ratio=(boundary-previous[0])/(unwrapped-previous[0]);
   const crossing=previous[1]+ratio*(next[1]-previous[1]);
   segments[segments.length-1].push([boundary,crossing]);
   segments.push([[-boundary,crossing],next]);
  }else segments[segments.length-1].push(next);
  previous=next;
 }
 return segments;
}
export function historicalOriginProjection(counts:ReadonlyMap<string,number>){
 const reportingAnchor=anchor('US');
 if(!reportingAnchor)throw Error('Missing pinned reporting country label');
 const links:ReportedOriginLink[]=[],countries=new Set<string>(),unmapped:string[]=[],values=new Map<string,number>();
 const rows=[...counts].filter(([,n])=>Number.isSafeInteger(n)&&n>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 for(const [origin,n] of rows){
  const from=anchor(origin);
  if(!from){unmapped.push(origin);continue;}
  countries.add(origin);values.set(origin,n);
  if(origin!=='US')links.push({origin,segments:schematicOriginSegments(from,reportingAnchor)});
 }
 return {rows,countries,values,unmapped,context:{links,reportingAnchor} satisfies ReportedOriginContext,total:rows.reduce((n,r)=>n+r[1],0)};
}
