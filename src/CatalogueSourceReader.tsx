import type {ReactNode} from 'react';
import type {CatalogueScope} from './catalogue-policy';
import type {CatalogueClaim, Claim, Source} from './model';
import {CatCatalogueComparison} from './CatCatalogueComparison';
import './catalogue-source-reader.css';

export function CatalogueSourceReader({claim,scope,source,editionRows,renderLink}:{
  claim:Claim;scope:CatalogueScope;source:Source;editionRows:CatalogueClaim[];
  renderLink:(claim:Claim,label?:string)=>ReactNode;
}){
  const catSoftware=claim.id==='product-catalogue-order-2024-86191';
  const catSystem=catSoftware?editionRows.find(row=>row.id==='product-catalogue-order-2024-86295'):undefined;
  return <section className={catSoftware?'catalogue-reader catalogue-reader-cat':'catalogue-reader'} aria-labelledby="catalogue-reader-title">
    <p className="kicker">READ IN APP</p>
    <h4 id="catalogue-reader-title">Catalogue source reader</h4>
    <p>Read the verified facts below without opening the original PDF. This is a structured summary of selected rows, not the complete catalogue or a reproduction of its pages.</p>
    <div className="catalogue-reader-grid">
      <section className="catalogue-reader-panel" aria-labelledby="catalogue-facts-title">
        <h5 id="catalogue-facts-title">Facts recorded for this reference</h5>
        <dl>
          <dt>Catalogue reference</dt><dd>{claim.relatedKey}</dd>
          <dt>Catalogue designation (normalized)</dt><dd>{scope.designation}</dd>
          <dt>Source location</dt><dd>{claim.locator}</dd>
        </dl>
        <p><strong>What this supports:</strong> This reference appears under this designation in the selected catalogue file.</p>
      </section>
      <section className="catalogue-reader-panel" aria-labelledby="catalogue-file-title">
        <h5 id="catalogue-file-title">File and review details</h5>
        <dl>
          <dt>Source file</dt><dd>{source.title}</dd>
          <dt>Catalogue file edition</dt><dd>{scope.edition}</dd>
          <dt>Publication language</dt><dd>{scope.language}</dd>
          <dt>Publication region</dt><dd>{scope.publicationRegion??'No region specified'}</dd>
          <dt>Evidence jurisdiction</dt><dd>Not asserted</dd>
          <dt>Publisher</dt><dd>{source.publisher}</dd>
          <dt>Reviewed / retrieved</dt><dd>{source.retrievedAt}</dd>
          <dt>Verification</dt><dd>Original PDF checked and hashed</dd>
        </dl>
        <details><summary>Show file fingerprint</summary><p>SHA-256: <code>{source.sha256}</code></p></details>
      </section>
    </div>
    <div className="catalogue-reader-limit"><strong>What it does not show:</strong> {claim.limit} The file edition is not an activity date, and the publication region is not a country of sale or regulatory jurisdiction.</div>
    {catSoftware&&<CatCatalogueComparison systemLink={catSystem?renderLink(catSystem,'Read CAT system REF 86295 in this edition'):undefined}/>}
    <section aria-labelledby="catalogue-file-index-title">
      <h5 id="catalogue-file-index-title">Other parsed references in this file</h5>
      <p>Only references included in this public release are listed. Links marked outside your filters switch to the selected reference.</p>
      <ul className="catalogue-edition-list">{editionRows.filter(row=>row.id!==claim.id).map(row=>
        <li key={row.id}>{renderLink(row,'Read REF '+row.relatedKey+' · '+row.catalogueScope.designation)}
          <small>{row.locator}</small></li>)}</ul>
    </section>
    <p className="catalogue-original-link"><a href={source.url} target="_blank" rel="noreferrer">Open original source (new tab)</a> <small>Optional verification</small></p>
  </section>;
}
