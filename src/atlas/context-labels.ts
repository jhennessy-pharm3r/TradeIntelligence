import labels from './natural-earth-labels.runtime.json' with {type:'json'};
type Label=[name:string,lat:number,lon:number,rank:number];
type Candidate={name:string;lat:number;lon:number;kind:'country'|'place'};
type Rectangle={x0:number;x1:number;y0:number;y1:number};

// Display annotations only. No match keys, filters, or evidence callbacks.
export function visibleContextLabels(zoom:number,width:number,height:number,project:(lat:number,lon:number)=>{x:number;y:number}):Candidate[]{
  const available=zoom>=2?(labels.places as Label[]):(labels.countries as Label[]);
  const kind=zoom>=2?'place':'country';
  const max=width<480?13:34;
  const rectangles:Rectangle[]=[];
  const out:Candidate[]=[];
  for(const [name,lat,lon,rank] of available){
    if((zoom<.5&&rank>3)||(zoom>=2&&zoom<3.5&&rank>2))continue;
    const {x,y}=project(lat,lon);
    const half=Math.min(100,19+name.length*3.2);
    const next={x0:x-half,x1:x+half,y0:y-9,y1:y+9};
    if(next.x0<4||next.x1>width-4||next.y0<3||next.y1>height-3)continue;
    if(rectangles.some(r=>next.x0<r.x1&&r.x0<next.x1&&next.y0<r.y1&&r.y0<next.y1))continue;
    rectangles.push(next);out.push({name,lat,lon,kind});
    if(out.length===max)break;
  }
  return out;
}
