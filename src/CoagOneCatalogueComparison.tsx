import type {ReactNode} from 'react';
import receipt from '../lanes/d-i-coagone-catalogue-20261210/receipt.json';

type Edition=keyof typeof receipt.publicCatalogueNotes;
const recordIds=new Set(Object.keys(receipt.publicLabelerRecords).map(di=>'gudid-'+di));
export const isCoagOneServerRecord=(recordId:string)=>recordIds.has(recordId);

function EditionLink({edition,children}:{edition:Edition;children:ReactNode}){
  const s=receipt.publicCatalogueNotes[edition];
  return <a href={s.url+'#page='+s.pdfPage} target="_blank" rel="noreferrer">{children}</a>;
}

export function CoagOneCatalogueComparison(){
  return <details className="coagone-comparison">
    <summary>Compare Coag.One catalogue references</summary>
    <section aria-label="Coag.One catalogue comparison">
      <p><strong>86765 is the server licence.</strong> Four Stago catalogues print this number. Neither the catalogue number nor the licence name identifies V7 or V8 on its own. Open the other version below to see its own U.S. device identifier.</p>
      <ul className="catalogue-edition-list">
        <li><strong>Gateway kit:</strong> The <EditionLink edition="canada2022">2022 Canada-hosted catalogue, p. 24</EditionLink> and <EditionLink edition="global2024">2024 global catalogue, p. 24</EditionLink> print 89465. The <EditionLink edition="us2024">2024 U.S.-hosted catalogue, p. 19</EditionLink> and <EditionLink edition="us2025">2025 U.S.-hosted catalogue, p. 17</EditionLink> print 87735. Both use the Connect.One Gateway kit name; the catalogues do not establish interchangeability.</li>
        <li><strong>Other licence references:</strong> 86785 is the instrument connection licence in all four. The 2022 Canada-hosted and 2024 global editions print 86775 for the SCE upgrade. The 2024 U.S.-hosted edition separately lists Workcell licence 86780.</li>
      </ul>
      <p>Page numbers refer to the PDFs. These are descriptions as published, not evidence of current availability, market authorization, software compatibility or a shipment.</p>
    </section>
  </details>;
}
