import {useLayoutEffect,useRef} from 'react';
import "./fda-listing-evidence.css";
import {filedApplicationHref,filedApplicationReference} from './fda-filed-application-reference';
import type {selectFdaListingEvidence} from './fda-listing-evidence';
import {prepareDirectoryReturnFocus,type readDirectoryFilingTarget} from './stago-listing-directory-bridge';

type Evidence=NonNullable<ReturnType<typeof selectFdaListingEvidence>>;
export function FdaListingEvidence({evidence,target}:{evidence:Evidence;target?:ReturnType<typeof readDirectoryFilingTarget>}){
  const {fei,rows,registrationKey,totalLinks,labelRows,labelStrings,productCode,legacyCodeRows}=evidence;
  const filingsDisclosure=useRef<HTMLDetailsElement>(null);
  const exactName=useRef<HTMLLIElement>(null);
  const focusId=target?.label.id;
  const application=target&&filedApplicationReference(target,evidence.packagedOn);
  useLayoutEffect(()=>{
    const name=exactName.current, outer=filingsDisclosure.current;
    const listing=name?.closest('details');
    if(!focusId||!name||!outer||!listing||listing===outer||!outer.contains(listing))return;
    // A native close can change .open without changing React's prior prop.
    // Reopen only this exact path when a different name is selected.
    outer.open=true;
    listing.open=true;
    name.focus();
  },[focusId]);
  return <section className="fda-listing-evidence" aria-labelledby="fda-listing-title">
    <h4 id="fda-listing-title">FDA device listings: selected equipment</h4>
    <p>For exact FEI {fei}, this snapshot presents {rows.length} ordinary-equipment listing records and {labelRows} proprietary-name records as filed, representing {labelStrings} distinct name strings. One listing can contain multiple names, and the same name can appear in multiple listings. Neither count is a product count.</p>
    <details ref={filingsDisclosure} open={target?true:undefined}>
      <summary>Read {rows.length} FDA equipment listing records</summary>
      <p>{evidence.publisher} archives packaged <time dateTime={evidence.packagedOn}>{evidence.packagedOn}</time>; retrieved <time dateTime={evidence.retrievedOn}>{evidence.retrievedOn}</time>. Packaging is not a listing or effective date. Each selected listing has FDA code {productCode} in this snapshot.</p>
      {legacyCodeRows===null?<p>The FDA file has {totalLinks} exact listing links for this registration key. This reader includes {rows.length} selected ordinary-equipment links from the archived file, not the complete facility listing catalogue. This snapshot is not a statement about current listings.</p>:
        <p>The FDA file has {totalLinks} exact listing links for this registration key and {legacyCodeRows} linked product-code rows. {totalLinks-rows.length} listing records are outside this equipment selection. This is not the complete facility listing catalogue.</p>}
      <p>Listing and product-code records do not establish FDA approval, current registration or availability, where a device was made, catalogue REF or UDI identity, or a shipment.</p>
      <ul aria-label="Selected FDA equipment listings">
        {rows.map(row=><li key={row.id}>
          <details open={target?.row.id===row.id?true:undefined}>
            <summary>FDA listing {row.id}: {row.labels[0].text}</summary>
            <dl>
              <dt>Registration key</dt><dd>{registrationKey}</dd>
              <dt>FDA registration-listing ID</dt><dd>{row.id}</dd>
              <dt>FDA FILE ID</dt><dd>{row.fileId}</dd>
              <dt>FDA product code</dt><dd>{row.productCode}</dd>
              <dt>Exact source locations (header included)</dt>
              <dd>registration_listing.txt record {row.listingRecord}; Listing_PCD.txt record {row.codeRecord}</dd>
            </dl>
            <p>Names as filed, with source row locations:</p>
            <ul aria-label="Proprietary name rows">
              {row.labels.map(label=>{
                const selected=target?.row.id===row.id&&focusId===label.id;
                return <li key={label.id} ref={selected?exactName:undefined} tabIndex={selected?-1:undefined} data-selected-fda-name={selected?label.id:undefined}>
                  <strong>{label.text}</strong><br/>
                  <small>Listing_Proprietary_Name.txt record {label.archiveRecord}, name ID {label.id}</small>
                  {selected&&target&&<>
                    <p>Exact directory combination verified in this FDA archive. This is one name as filed, not an independently identified commercial product, approval, production site, or evidence of trade.</p>
                    <p><a href={target.directoryHref} onClick={event=>{
                      if(event.nativeEvent.isTrusted&&!event.defaultPrevented&&event.button===0&&
                         !event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey)prepareDirectoryReturnFocus(target);
                    }}>View this filed name in the FDA listing directory</a></p>
                    {application&&<p>
                      <a href={filedApplicationHref(application.hash,location)} rel="noreferrer"
                        data-finding-opener={'fda-filed-application:'+target.directoryId}>Filed application reference</a>
                      {' '}{application.application} (JPA). The listing snapshot was packaged <time dateTime={evidence.packagedOn}>{evidence.packagedOn}</time>;
                      {' '}FDA’s separate historical decision is dated <time dateTime={application.decisionDate}>{application.decisionDate}</time>.
                      {' '}The shared reference does not establish the same product, current approval, ownership, operations or trade.
                    </p>}
                  </>}
                </li>;
              })}
            </ul>
          </details>
        </li>)}
      </ul>
      <details>
        <summary>Show four FDA archive fingerprints and links</summary>
        <p>Facility anchor: Registration.txt record {evidence.anchorRecord} (header included). The exact registration key links the facility to the listing file; the exact FDA FILE ID links the listing to its product-code and proprietary-name rows.</p>
        {legacyCodeRows===null&&<p>Other listing links in this snapshot: {evidence.mixedOutsideScope} mixed-code outside scope, {evidence.soleScopeUnresolved} equipment scope unresolved, {evidence.otherClassNotAssessed} other-class not assessed. {evidence.unprojectedLabelRows} other name rows on selected listings are not displayed.</p>}
        <ul>
          {evidence.archives.map(source=><li key={source.kind}>
            <a href={source.url} target="_blank" rel="noreferrer">FDA {source.member} ZIP (new tab)</a>
            <br/><small>SHA-256: <code>{source.sha256}</code></small>
          </li>)}
        </ul>
        <a href={evidence.layoutUrl} target="_blank" rel="noreferrer">FDA file layout (new tab)</a>
      </details>
    </details>
  </section>;
}
