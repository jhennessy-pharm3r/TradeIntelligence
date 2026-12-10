import type {Route} from './model';
import receipt from '../lanes/d-i-eudamed-identities-20261210/receipt.json';

const plain=(value:string)=>value.trim().toLowerCase().replace(/®/g,'').replace(/\s+/g,' ');
const conflict=receipt.fieldSafetyNotice.referencesByPrimaryDI as Readonly<Record<string,string|undefined>>;
export function selectEudamedDevices(route:Route){
  if(route.page!=='products'||route.jurisdiction||route.record)return [];
  const q=plain(route.q);
  if(!q)return [];
  return receipt.devices.filter(r=>q===plain(r.PRIMARY_DI)||q===plain(r.BASIC_UDI)||
    q===plain(r.TRADE_NAME)||q===r.REFERENCE||q===conflict[r.PRIMARY_DI]||
    (q==='sthemo'&&conflict[r.PRIMARY_DI]!==undefined));
}

export function EudamedDeviceEvidence({route}:{route:Route}){
  const rows=selectEudamedDevices(route);
  if(!rows.length)return null;
  const hasConflict=rows.some(row=>conflict[row.PRIMARY_DI]!==undefined);
  return <section className="ledger" aria-labelledby="eudamed-device-title">
    <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
    <h2 id="eudamed-device-title" tabIndex={-1}>Catalogue references in EUDAMED</h2>
    <p>These are identifiers as filed in the European Commission extract refreshed December 9, 2026. The extract date is not the registration date.</p>
    {hasConflict&&<p><strong>The catalogue numbers differ across sources.</strong> Stago’s February 20, 2026 safety notice prints the same names and device identifiers, but prints the two catalogue numbers the other way round. Keep both readings. Do not identify the analyzer by the catalogue number alone.</p>}
    <ul className="records">{rows.map(r=><li key={r.PRIMARY_DI}><article aria-label={r.TRADE_NAME+' in EUDAMED'}>
      <h3>{r.TRADE_NAME}</h3>
      <dl>
        <dt>Manufacturer as filed</dt><dd>{r.MF_NAME} · {r.MF_SRN}</dd>
        <dt>Primary device identifier</dt><dd>{r.PRIMARY_DI}</dd>
        <dt>Basic device identifier</dt><dd>{r.BASIC_UDI}</dd>
        <dt>Catalogue reference in EUDAMED</dt><dd>{r.REFERENCE}</dd>
        {conflict[r.PRIMARY_DI]&&<><dt>Catalogue code in the Stago safety notice</dt><dd>{conflict[r.PRIMARY_DI]}</dd></>}
      </dl>
    </article></li>)}</ul>
    <details><summary>Original sources and scope</summary>
      <ul>
        <li><a href={receipt.extract.documentation} target="_blank" rel="noreferrer">Official EUDAMED extract and download documentation</a></li>
        {hasConflict&&receipt.fieldSafetyNotice.sources.map(s=><li key={s.publisher}><a href={s.url} target="_blank" rel="noreferrer">{s.publisher} · Stago notice RC-25-0034, PDF page 1</a></li>)}
      </ul>
      {hasConflict&&<p>Swissmedic and Netherlands IGJ host copies of the same manufacturer notice. They are not separate identity determinations. This comparison does not show that the notice was corrected.</p>}
      <p>The extract screen found {receipt.extract.candidateRows} records across three manufacturer labels, counting identifier and version together. This is not a total of marketed Stago products.</p>
      <ul className="catalogue-edition-list">{receipt.extract.manufacturerLabels.map(row=><li key={row.SRN}>{row.name}: {row.rows} source rows</li>)}</ul>
    </details>
    <p>Registry and document evidence only. No current authorization, shipment, purchase, installation or clinical use is inferred.</p>
  </section>;
}
