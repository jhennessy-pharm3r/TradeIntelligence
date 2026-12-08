import type {selectFreeProteinSRelated} from './free-protein-s-related-notices';

const catalogue='https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=50';
export function FreeProteinSRelatedNotices({records}:{records:ReturnType<typeof selectFreeProteinSRelated>}){
 if(!records.length)return null;
 return <section aria-labelledby="fps-related-title" className="catalogue-reader">
  <h3 id="fps-related-title">Other source notices and scope</h3>
  {records.map(r=><details key={r.country}>
   <summary>{r.authority} · {r.id}</summary>
   {r.kind==='same-manufacturer-notice'?<>
    <p>This is another copy of the same manufacturer notice, RIS-25-0064, dated January 22, 2026. It prints the same 11 lot and device identifier pairs as the Dutch and Swiss copies, including the four FDA matches. These are not additional lots or a local distribution list.</p>
    {r.country==='IE'&&<p>The Irish index names the 6 mL kit; the source PDF covers both kit sizes.</p>}
   </>:<>
    <p>INVIMA’s report is dated March 19, 2026. Its presentation field puts 00527 with the S 2 kit and 00516 with S 6, in agreement with the <a href={catalogue} target="_blank" rel="noreferrer">Stago catalogue, printed page 48</a>. The report reverses those references in its narrative. This report is related by product name, not an exact lot or registration-to-catalogue match.</p>
    <p>The report lists Annar Diagnostica Import S.A.S. and Quimiolab S.A.S. in its importer field, and records Quimiolab saying it did not import or commercialize the product. The actual importer and affected Colombian lots are unverified; the lot annex was not available in the reviewed report.</p>
   </>}
   <p><a href={r.url} target="_blank" rel="noreferrer">Open {r.authority} source, page 1 (new tab)</a></p>
  </details>)}
 </section>;
}
