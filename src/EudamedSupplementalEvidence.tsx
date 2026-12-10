import {routeHref,type Route} from './model';
import satellite from '../lanes/d-i-eudamed-satellite-20261210/receipt.json';
import arteion from '../lanes/d-i-eudamed-arteion-20261210/receipt.json';
import start from '../lanes/d-i-eu-malaysia-start-max-20261210/receipt.json';

export const supplementalEuComparisons=[
 {key:'sta-satellite',label:'STA Satellite Max and cuvettes',query:'sta satellite eudamed',heading:'eudamed-satellite-title'},
 {key:'arteion',label:'Artéion sthemA 801 and HERA',query:'sthema 801 eudamed',heading:'eudamed-arteion-title'},
 {key:'start-max',label:'STart Max',query:'start max eudamed',heading:'eudamed-start-max-title'},
] as const;
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f®]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const same=(q:string,...values:string[])=>values.some(v=>q===norm(v));
export function selectSupplementalEuEvidence(route:Route){
 const none={satellite:[],arteion:[],startMax:[]} as const;
 if(route.page!=='products'||route.record||route.jurisdiction||!route.q.trim())return none;
 const q=norm(route.q);
 return {
  satellite:satellite.rows.filter(({eu:r})=>same(q,supplementalEuComparisons[0].query,r.PRIMARY_DI,r.BASIC_UDI,r.REFERENCE,r.TRADE_NAME)||q==='sta satellite'),
  arteion:arteion.euRows.filter(r=>same(q,supplementalEuComparisons[1].query,r.MF_NAME,r.MF_SRN,r.PRIMARY_DI,r.BASIC_UDI,r.TRADE_NAME,...r.REFERENCE.split(' / '))||same(q,'arteion','sthema 801')),
  startMax:start.euRows.filter(r=>same(q,supplementalEuComparisons[2].query,r.TRADE_NAME,r.PRIMARY_DI,r.BASIC_UDI,r.REFERENCE,'ref '+r.REFERENCE)),
 };
}
const Source=({url,children}:{url:string;children:string})=><a href={url} target="_blank" rel="noreferrer">{children}</a>;
export function EudamedSupplementalEvidence({route}:{route:Route}){
 const selected=selectSupplementalEuEvidence(route);
 return <>
 {selected.satellite.length>0&&<section className="ledger" aria-labelledby="eudamed-satellite-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="eudamed-satellite-title" tabIndex={-1}>STA Satellite Max and cuvettes in EUDAMED</h2>
  <p>Two analyzer versions share a basic device identifier. The cuvettes are a separate accessory with their own identifier. These records are separate from the four comparisons in the EU coverage summary.</p>
  <ul className="records">{selected.satellite.map(({eu,usLookup})=><li key={eu.UDI_DI_DATA_ULID}><article aria-label={'EU reference '+eu.REFERENCE}>
   <h3>{eu.TRADE_NAME} · {eu.REFERENCE}</h3>
   <dl><dt>EU manufacturer as filed</dt><dd>{eu.MF_NAME} · {eu.MF_SRN}</dd><dt>Primary device ID</dt><dd>{eu.PRIMARY_DI}</dd><dt>Basic device identifier</dt><dd>{eu.BASIC_UDI}</dd><dt>EU source row ID</dt><dd>{eu.UDI_DI_DATA_ULID}</dd></dl>
   {usLookup.match?<><p>The <Source url={usLookup.url}>U.S. AccessGUDID record</Source> and the <a href={routeHref({page:'products',jurisdiction:'TW',record:'',q:satellite.taiwanProjection.licence,twRegister:'snapshot'})}>Taiwan device record under licence {satellite.taiwanProjection.licence}</a> use this same primary ID.</p><p><Source url={satellite.canadaNotice.url}>Health Canada notice RA-77769</Source> names reference {satellite.canadaNotice.matchedReference}, without a device ID. The U.S. device record does not add this model to FDA recall event {satellite.priorNoticeReceipt.fdaEvent}.</p></>:<p>The <Source url={satellite.manufacturerCatalogue.url+'#page='+satellite.manufacturerCatalogue.pdfPageByReference[eu.REFERENCE as keyof typeof satellite.manufacturerCatalogue.pdfPageByReference]}>dated Stago catalogue</Source> prints this reference. AccessGUDID found no record for this exact ID on December 10, 2026.</p>}
  </article></li>)}</ul>
  <details><summary>Original source and scope</summary><p><Source url={satellite.euExtract.url}>European Commission extract (large download)</Source>. The matches are device-identity evidence, not proof of authorization, shipment, or interchangeability.</p></details>
 </section>}
 {selected.arteion.length>0&&<section className="ledger" aria-labelledby="eudamed-arteion-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="eudamed-arteion-title" tabIndex={-1}>Artéion sthemA 801 and HERA in EUDAMED</h2>
  <p>The December 9 extract has two Artéion registry records for one primary device ID. Their filed names, references and basic identifiers are distinct. Artéion is outside the three-manufacturer coverage summary for the four earlier comparisons.</p>
  <ul className="records">{selected.arteion.map(r=><li key={r.UDI_DI_DATA_ULID}><article aria-label={r.TRADE_NAME+' EU record'}>
   <h3>{r.TRADE_NAME}</h3>
   <dl><dt>Filed reference</dt><dd>{r.REFERENCE}</dd><dt>EU manufacturer as filed</dt><dd>{r.MF_NAME} · {r.MF_SRN}</dd><dt>Primary device ID</dt><dd>{r.PRIMARY_DI}</dd><dt>Basic device identifier</dt><dd>{r.BASIC_UDI}</dd><dt>EU source row ID</dt><dd>{r.UDI_DI_DATA_ULID}</dd></dl>
  </article></li>)}</ul>
  <p><Source url={arteion.companyAffiliation.url}>Stago’s affiliate list</Source> names Artéion; the <Source url={'https://annuaire-entreprises.data.gouv.fr/entreprise/'+arteion.legalRecord.siren}>French company register</Source> identifies the legal entity. The separate <Source url={arteion.separateResearchSource.url}>CHU Angers study listing</Source> names Artéion as sponsor but does not print the analyzer identifiers.</p>
  <details><summary>Original source and scope</summary><p><Source url={arteion.archive.url}>European Commission extract (large download)</Source>. The exact <Source url={arteion.usExactQuery.url}>AccessGUDID lookup</Source> returned no record on December 10, 2026. The sources do not establish an installation, a shipment, or U.S. authorization.</p></details>
 </section>}
 {selected.startMax.length>0&&<section className="ledger" aria-labelledby="eudamed-start-max-title">
  <p className="kicker">EU DEVICE REGISTRY · SUPPORTING EVIDENCE</p>
  <h2 id="eudamed-start-max-title" tabIndex={-1}>STart Max in EUDAMED and Malaysia</h2>
  <p>The December 9 EU extract lists two STart Max references under one basic device identifier. Each reference has its own primary device ID. Of those two references, only 59041 appears in the Malaysian registration reviewed here.</p>
  <ul className="records">{selected.startMax.map(r=>{
   const us=start.accessGudidExactSearches.find(check=>check.di===r.PRIMARY_DI);
   return <li key={r.UDI_DI_DATA_ULID}><article aria-label={'STart Max reference '+r.REFERENCE}>
    <h3>STart Max · {r.REFERENCE}</h3>
    <dl><dt>EU manufacturer as filed</dt><dd>{r.MF_NAME} · {r.MF_SRN}</dd><dt>Primary device ID</dt><dd>{r.PRIMARY_DI}</dd><dt>Basic device identifier</dt><dd>{r.BASIC_UDI}</dd><dt>EU source row ID</dt><dd>{r.UDI_DI_DATA_ULID}</dd></dl>
    {r.REFERENCE===start.malaysia.matchedAnalyzerRef?<p><Source url={start.malaysia.url}>{`Malaysia registration ${start.malaysia.registration}`}</Source> names this analyzer in entry {start.malaysia.matchedAnalyzerRow} of {start.malaysia.systemEntries} and lists {start.malaysia.representative} as authorized representative. The register prints a term of October 2, 2025 to October 1, 2030. The Malaysian record matches the product name and reference; it does not print the EU device ID. The 17 entries do not represent 17 analyzers.</p>:<p>The <Source url={start.stagoCatalogue.url}>{`2024 Stago catalogue, PDF page ${start.stagoCatalogue.pdfPage}`}</Source> names this reference. The catalogue does not print the EU device ID. This reference does not appear in the Malaysian registration reviewed here.</p>}
    {us?.httpStatus===404&&<p>The exact <Source url={us.url}>U.S. AccessGUDID lookup</Source> found no record on December 10, 2026. That does not establish U.S. authorization status.</p>}
   </article></li>;
  })}</ul>
  <details><summary>Original source and scope</summary><p><Source url={start.euExtract.url}>European Commission extract (large download)</Source>. A shared basic identifier does not establish interchangeability, shipment, or market availability. These records are separate from the four comparisons in the EU coverage summary.</p></details>
 </section>}
 </>;
}
