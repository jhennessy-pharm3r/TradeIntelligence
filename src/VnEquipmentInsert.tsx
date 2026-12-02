import type {Claim} from './model';
import {materialRegisterHref} from './material-evidence';
import {rememberHardwareMaterialReverse} from './material-navigation';
import {insertSource} from './vn-equipment-insert-policy';

export function VnEquipmentInsert({claim}:{claim:Claim}){
  const row=claim.insertScope;
  if(!row)return null;
  const materialHref=materialRegisterHref(claim);
  return <section className="catalogue-reader" aria-labelledby="vn-insert-title">
    <h4 id="vn-insert-title">Indexed product insert facts</h4>
    <dl><dt>Exact catalogue reference</dt><dd>{row.ref}</dd>
      <dt>Item as named</dt><dd>{row.designation}</dd><dt>Component described</dt><dd>{row.component}</dd>
      <dt>Packaging described</dt><dd>{row.pack}</dd><dt>Source language</dt><dd>{row.language}</dd>
      <dt>Displayed signature date</dt><dd>{row.visibleSignatureDate??'Not verified on this English page'}</dd>
    </dl>
    <p>The displayed signature date, where available, is not a verified digital signature, issue date or revision date. The original PDF was not retrieved and no file fingerprint is asserted.</p>
    {materialHref&&<p><a href={materialHref} data-hardware-material-reverse={row.ref} onClick={event=>rememberHardwareMaterialReverse(event,claim)}>Compare documented hardware materials for REF {row.ref}</a>. No qualified product-specific requirement link; not assessed.</p>}
    <a href={insertSource.url+'#page='+row.page} target="_blank" rel="noreferrer">Try original insert page {row.page} for REF {row.ref} (new tab)</a>
  </section>;
}
