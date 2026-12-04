import {useId,useMemo,useRef,useState} from 'react';
import {AtlasRenderer} from '../atlas/AtlasRenderer';
import {historicalOriginProjection} from './origin-map-model';
const names=new Intl.DisplayNames(['en'],{type:'region'});
const fmt=(n:number)=>n.toLocaleString('en-US');
const name=(code:string)=>/^[A-Z]{2}$/.test(code)?names.of(code)??code:code;
export function HistoricalOriginMap({counts,selected,onSelect}:{counts:ReadonlyMap<string,number>;selected:string;onSelect:(origin:string)=>void}){
 const [open,setOpen]=useState(false),id=useId();
 const mapToggle=useRef<HTMLButtonElement>(null);
 const p=useMemo(()=>historicalOriginProjection(counts),[counts]);
 if(!p.rows.length)return null;
 return <section className="history-origin-map" aria-labelledby={id+'-title'}>
  <h3 id={id+'-title'}>Reported origins and FDA jurisdiction</h3>
  <p id={id+'-scope'}>The selected records are FDA archive occurrences with a reported origin. Dashed connections run from country-label anchors to the United States, the reporting jurisdiction. They are not physical routes, deliveries, destinations or shipment volumes. Domestic U.S. observations have no international connection.</p>
  <button type="button" ref={mapToggle} aria-expanded={open} aria-controls={id+'-view'} onClick={()=>setOpen(v=>!v)}>{open?'Hide reported-origin map':'Explore reported-origin map'}</button>
  <div id={id+'-view'} hidden={!open}>{open&&<>
   <p role="status">{fmt(p.total)} selected archive occurrences across {p.rows.length} reported origins · {p.context.links.length} international reporting connections</p>
   <h4 id={id+'-map'}>Reported origin → U.S. FDA jurisdiction</h4>
   <AtlasRenderer countries={p.countries} country={selected} color="#407e79" countryValues={p.values} reportedOriginContext={p.context} onSelect={onSelect}
    expanded workspace={false} regional={false} localPlaces={[]} points={[]} address="" onAddressSelect={()=>{}} labelledBy={id+'-map'} describedBy={id+'-scope'}/>
   <p>Legend: shaded countries = selected reported origin counts; dashed lines = reporting connection; outlined circle = U.S. FDA reporting jurisdiction, not a facility.</p>
   {!!p.unmapped.length&&<p>{p.unmapped.length} reported origins have no reviewed country-label anchor; they remain in the table.</p>}
   <div className="history-origin-rows" role="group" aria-label="Reported origins in current selection">{p.rows.map(([code,n])=><button type="button" key={code} aria-pressed={selected===code} onClick={()=>onSelect(code)}><span>{name(code)} · {code==='US'?'Domestic observation':'Reported origin'}</span><strong>{fmt(n)}</strong></button>)}</div>
   {!!selected&&<button type="button" onClick={event=>{
    // The clear control disappears. Send keyboard/AT focus to the stable map
    // toggle in the same panel, without jumping the page for pointer users.
    if(event.detail===0)mapToggle.current?.focus();
    onSelect('');
   }}>Clear reported-origin filter</button>}
   <p>Country selection changes only the existing reported-origin filter; the grouped archive table, totals and exports follow that filter. Evidence jurisdiction and facility geography remain separate.</p>
  </>}</div>
 </section>;
}
