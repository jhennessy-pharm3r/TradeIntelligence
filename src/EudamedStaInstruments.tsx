import type {Route} from './model';
import runtime from './eudamed-sta-instruments.runtime.json';

type DeviceRow=[primaryDi:string,basicDi:string,reference:string,euName:string,euRow:string,usName:string|null];
const norm=(s:string)=>s.trim().toLowerCase().replace(/®/g,'').replace(/\s+/g,' ');
const filed=runtime.rows as DeviceRow[];
export function selectEudamedStaInstruments(route:Route){
 if(route.page!=='products'||route.jurisdiction||route.record)return [];
 const q=norm(route.q);
 if(!q)return [];
 if(q==='sta eudamed')return filed;
 const group=Object.entries(runtime.groups).find(([,name])=>q===norm(name))?.[0];
 return filed.filter(([di,basic,reference,name])=>basic===group||[di,basic,reference,name].some(v=>norm(v)===q));
}

export function EudamedStaInstruments({route}:{route:Route}){
 const rows=selectEudamedStaInstruments(route);
 if(!rows.length)return null;
 return <section className="ledger" aria-labelledby="eudamed-sta-instruments-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="eudamed-sta-instruments-title" tabIndex={-1}>STA Compact Max and STA R Max device versions</h2>
  <p>The December 9, 2026 EUDAMED extract shows 19 separate device IDs in two basic-identifier groups: five for STA Compact Max and 14 for STA R Max. Six also matched a U.S. model by exact device ID. A shared basic identifier or similar name does not make two versions interchangeable.</p>
  <ul className="records">{rows.map(([di,basic,ref,name,sourceRow,usName])=><li key={di}><article aria-label={ref+' device comparison'}>
   <h3>{name} · {ref}</h3>
   <dl><dt>EU manufacturer as filed</dt><dd>{runtime.manufacturer.join(' · ')}</dd><dt>Primary device identifier</dt><dd>{di}</dd><dt>Basic device identifier</dt><dd>{basic}</dd><dt>EU source row ID</dt><dd>{sourceRow}</dd></dl>
   {usName?<p>U.S. label as filed: {usName} · model {ref}. <a href={'https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di} target="_blank" rel="noreferrer">Original AccessGUDID record</a></p>:<p>AccessGUDID returned no record for this exact identifier on December 10, 2026. That is not a U.S. authorization or market-availability determination.</p>}
  </article></li>)}</ul>
  <details><summary>Original source and scope</summary><p><a href={runtime.source} target="_blank" rel="noreferrer">European Commission · EUDAMED extract</a></p>
   <p>The EU and U.S. names are shown as filed. This comparison does not establish configuration equivalence, regulatory status, purchase or shipment.</p>
  </details>
 </section>;
}
