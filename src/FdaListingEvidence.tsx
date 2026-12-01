import "./fda-listing-evidence.css";
import receipt from '../lanes/d-fda-listings/receipt.json';

export function FdaListingEvidence({fei}:{fei:string}){
  if(fei!==receipt.scope.fei) return null;
  const scope=receipt.scope;
  const coverage=receipt.coverage;
  const [year,month,day]=receipt.sources[0].member_packaging_timestamp_unzoned;
  const date=[year,month,day].map(n=>String(n).padStart(2,'0')).join('-');
  return <section className="fda-listing-evidence" aria-labelledby="fda-listing-title">
    <h4 id="fda-listing-title">FDA device listings: selected equipment</h4>
    <p>For exact FEI {scope.fei}, this snapshot presents {coverage.published_listing_records} ordinary-equipment listing records and {coverage.published_proprietary_name_observations} proprietary-name records as filed, representing {coverage.distinct_proprietary_name_strings} distinct name strings. One listing can contain multiple names, and the same name can appear in multiple listings. Neither count is a product count.</p>
    <details>
      <summary>Read {coverage.published_listing_records} FDA equipment listing records</summary>
      <p>U.S. FDA archives packaged <time dateTime={date}>{date}</time>; retrieved <time dateTime={receipt.retrieved_on}>{receipt.retrieved_on}</time>. Packaging is not a listing or effective date. Each selected listing has FDA code {scope.product_code} in this snapshot.</p>
      <p>The FDA file has {coverage.facility_listing_links} exact listing links for this registration key and {coverage.fda_product_code_rows} linked product-code rows. {coverage.other_code_out_of_scope+coverage.same_code_out_of_scope} listing records are outside this equipment selection. This is not the complete facility listing catalogue.</p>
      <p>Listing and product-code records do not establish FDA approval, current registration or availability, where a device was made, catalogue REF or UDI identity, or a shipment.</p>
      <ul aria-label="Selected FDA equipment listings">
        {receipt.listings.map(row=><li key={row.listing_id}>
          <details>
            <summary>FDA listing {row.listing_id}: {row.proprietary_names[0].name_as_filed}</summary>
            <dl>
              <dt>Registration key</dt><dd>{scope.registration_key}</dd>
              <dt>FDA registration-listing ID</dt><dd>{row.listing_id}</dd>
              <dt>FDA FILE ID</dt><dd>{row.file_id}</dd>
              <dt>FDA product code</dt><dd>{row.product_code}</dd>
              <dt>Exact source locations (header included)</dt>
              <dd>registration_listing.txt record {row.listing_record}; Listing_PCD.txt record {row.code_record}</dd>
            </dl>
            <p>Names as filed, with source row locations:</p>
            <ul aria-label="Proprietary name rows">
              {row.proprietary_names.map(n=><li key={n.proprietary_name_id}>
                <strong>{n.name_as_filed}</strong><br/>
                <small>Listing_Proprietary_Name.txt record {n.record}, name ID {n.proprietary_name_id}</small>
              </li>)}
            </ul>
          </details>
        </li>)}
      </ul>
      <details>
        <summary>Show four FDA archive fingerprints and links</summary>
        <p>Facility anchor: Registration.txt record {scope.facility_address_record} (header included). The exact registration key links the facility to the listing file; the exact FDA FILE ID links the listing to its product-code and proprietary-name rows.</p>
        <ul>
          {receipt.sources.map(source=><li key={source.kind}>
            <a href={source.url} target="_blank" rel="noreferrer">FDA {source.member} ZIP (new tab)</a>
            <br/><small>SHA-256: <code>{source.sha256}</code></small>
          </li>)}
        </ul>
        <a href={receipt.layout_url} target="_blank" rel="noreferrer">FDA file layout (new tab)</a>
      </details>
    </details>
  </section>;
}
