import type {filedCountryChoices,FiledCountrySelection} from './facility-country-coverage.ts';

type Point=[number,number];
type Ring=Point[];
type Polygon=Ring[];
type Viewport=[number,number,number,number];
export type Outline={main:string;inset?:string};
const codes=new Set(['DE','FR','IE','US']);
const object=(value:unknown):Record<string,unknown>|null=>
  value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const position=(v:unknown):v is Point=>Array.isArray(v)&&v.length===2&&
  v.every((n,i)=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=(i===0?180:90));
const ring=(v:unknown):v is Ring=>Array.isArray(v)&&v.length>=4&&v.every(position)&&
  v[0][0]===v[v.length-1][0]&&v[0][1]===v[v.length-1][1];
const polygon=(v:unknown):v is Polygon=>Array.isArray(v)&&v.length>0&&v.every(ring);

function project(parts:Polygon[],[x,y,w,h]:Viewport){
  const points=parts.flat(2);
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.max(...ys),bottom=Math.min(...ys);
  if(left===right||top===bottom)return '';
  const scale=Math.min(w/(right-left),h/(top-bottom));
  const dx=x+(w-(right-left)*scale)/2,dy=y+(h-(top-bottom)*scale)/2;
  const point=([lon,lat]:Point)=>`${(dx+(lon-left)*scale).toFixed(2)},${(dy+(top-lat)*scale).toFixed(2)}`;
  return parts.flat().map(r=>`M${r.slice(0,-1).map(point).join('L')}Z`).join('');
}

export function boundaryOutlines(value:unknown):ReadonlyMap<string,Outline>{
  const collection=object(value),out=new Map<string,Outline>();
  if(collection?.type!=='FeatureCollection'||!Array.isArray(collection.features)||
      collection.features.length!==codes.size)return out;
  for(const value of collection.features){
    const feature=object(value),code=object(feature?.properties)?.countryCode,geometry=object(feature?.geometry);
    if(feature?.type!=='Feature'||typeof code!=='string'||!codes.has(code)||out.has(code))return new Map();
    const c=geometry?.coordinates;
    const parts=geometry?.type==='Polygon'&&polygon(c)?[c]:
      geometry?.type==='MultiPolygon'&&Array.isArray(c)&&c.length&&c.every(polygon)?c:[];
    if(!parts.length)return new Map();
    if(code==='FR'){
      // The reviewed French Guiana part sits across the Atlantic; the inset
      // preserves that shape without implying a location or a common scale.
      const isGuiana=(p:Polygon)=>p[0].every(([lon,lat])=>lon< -50&&lon> -56&&lat>1&&lat<7);
      const detached=parts.filter(isGuiana),mainland=parts.filter(p=>!isGuiana(p));
      if(detached.length!==1||mainland.length!==2)return new Map();
      const main=project(mainland,[4,4,70,56]),inset=project(detached,[85,15,30,32]);
      if(!main||!inset)return new Map();
      out.set(code,{main,inset});
    }else{
      const main=project(parts,[4,4,112,56]);
      if(!main)return new Map();
      out.set(code,{main});
    }
  }
  return out;
}

export function filedCountryOutlineChoices(choices:ReturnType<typeof filedCountryChoices>,
                                           outlines:ReadonlyMap<string,Outline>){
  return choices.flatMap(({key,label,count})=>{
    if(!key.startsWith('country:')||count<=0)return [];
    const outline=outlines.get(key.slice(8));
    return outline?[{key:key as FiledCountrySelection,label,count,outline}]:[];
  });
}
