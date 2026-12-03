/** Public-demo basemap network boundary. Never pass evidence/search values to it. */
export const OPENFREEMAP_STYLE='https://tiles.openfreemap.org/styles/positron';
export const OPENFREEMAP_ORIGIN='https://tiles.openfreemap.org';
export const ATLAS_MODE_KEY='pharm3r-atlas-mode';
export type OwnerBasemap={style:string;archive:string;directory:string};
const clean=(url:URL)=>!url.username&&!url.password&&!url.search&&!url.hash;
export function ownerBasemap(base:string,style?:string,archive?:string):OwnerBasemap|undefined{
  if(!style&&!archive)return undefined;
  if(!style||!archive)throw Error('Both owner map style and PMTiles archive must be configured');
  const directory=new URL('./maps/',base),s=new URL(style,base),a=new URL(archive,base);
  const permitted=(u:URL)=>clean(u)&&u.origin===directory.origin&&u.pathname.startsWith(directory.pathname);
  if(!permitted(s)||!permitted(a)||!s.pathname.endsWith('.json')||!a.pathname.endsWith('.pmtiles'))
    throw Error('Owner basemap must use the same-origin maps directory and a pinned JSON/PMTiles pair');
  return {style:s.href,archive:a.href,directory:directory.href};
}
export function allowedBasemapRequest(raw:string,owner?:OwnerBasemap):string{
  if(raw.startsWith('pmtiles://')){
    if(!owner)throw Error('Unconfigured PMTiles request');
    const u=new URL(raw.slice('pmtiles://'.length)),a=new URL(owner.archive);
    if(clean(u)&&u.origin===a.origin&&(u.pathname===a.pathname||
       (u.pathname.startsWith(a.pathname+'/')&&/^\/\d+\/\d+\/\d+(?:\.[a-z]+)?$/.test(u.pathname.slice(a.pathname.length)))))return raw;
    throw Error('Unapproved PMTiles archive');
  }
  const u=new URL(raw);
  if(!clean(u))throw Error('Map URL contains unexpected credentials, query or fragment');
  if(owner){
    const d=new URL(owner.directory);
    if(u.origin===d.origin&&u.pathname.startsWith(d.pathname))return u.href;
  }else if(u.origin===OPENFREEMAP_ORIGIN&&u.protocol==='https:')return u.href;
  throw Error('Unapproved basemap origin');
}
