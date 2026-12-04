import {Fragment} from 'react';
import type {Claim,Route,Source} from './model';
import {lemgoGleifReporting} from './lemgo-gleif-reporting';

const captions={
  DIRECT_ACCOUNTING_CONSOLIDATION_PARENT:'Direct accounting-consolidation parent',
  ULTIMATE_ACCOUNTING_CONSOLIDATION_PARENT:'Ultimate accounting-consolidation parent',
} as const;

export function LemgoGleifReporting({route,claim,source}:{route:Route;claim:Claim;source:Source}){
  const approved=lemgoGleifReporting(route,claim,source);
  if(!approved)return null;
  const {publisher,capturedOnUtc,identity,exceptions,originals}=approved;
  const identitySource=originals[0];
  return <section className="catalogue-reader" aria-labelledby="lemgo-gleif-title">
    <h4 id="lemgo-gleif-title">GLEIF: Lemgo legal identity and reporting exceptions</h4>
    <p>Supporting LEI reference data from the {publisher}, captured <time dateTime={capturedOnUtc}>{capturedOnUtc}</time> UTC. The capture date is not a German registration date or a date of ownership.</p>
    <div className="catalogue-reader-grid">
      <section className="catalogue-reader-panel" aria-labelledby="lemgo-gleif-key">
        <h5 id="lemgo-gleif-key">Legal identity as reported by GLEIF</h5>
        <dl>
          <dt>Registered name as reported</dt><dd>{identity.name}</dd>
          <dt>Legal Entity Identifier (LEI)</dt><dd><code>{identity.lei}</code></dd>
          <dt>Registration identifier as reported</dt><dd>{identity.registrationIdentifier}</dd>
          <dt>Registration authority</dt><dd>{identity.court} (<code>{identity.authorityCode}</code>)</dd>
        </dl>
        <p>This is the LEI record, not an independent German court extract.</p>
      </section>
      <section className="catalogue-reader-panel" aria-labelledby="lemgo-gleif-exceptions">
        <h5 id="lemgo-gleif-exceptions">Accounting-consolidation reporting</h5>
        <dl>
          {exceptions.map(e=><Fragment key={e.category}>
            <dt>{captions[e.category as keyof typeof captions]}</dt><dd>Reporting exception: <code>{e.reasonAsReported}</code></dd>
          </Fragment>)}
        </dl>
        <p>No named parent or validity interval was supplied in either exception. The code does not establish that there is no parent, identify a parent, or establish current ownership, equity or control.</p>
      </section>
    </div>
    <p>This supporting record is separate from the company directory listing. It does not establish a site or operations.</p>
    <details>
      <summary>Audit the GLEIF records</summary>
      <dl>
        <dt>Original records captured</dt><dd><time dateTime={capturedOnUtc}>{capturedOnUtc}</time> UTC</dd>
        <dt>Identity record field locations</dt><dd><code>{identitySource.locator}</code></dd>
        <dt>Identity record SHA-256</dt><dd><code>{identitySource.sha256}</code></dd>
        {exceptions.map((e,i)=><Fragment key={e.category}>
          <dt>{captions[e.category as keyof typeof captions]} record field location</dt><dd><code>{originals[i+1].locator}</code></dd>
          <dt>{captions[e.category as keyof typeof captions]} record SHA-256</dt><dd><code>{originals[i+1].sha256}</code></dd>
        </Fragment>)}
        <dt>GLEIF registration authority list version</dt><dd>{approved.authorityDictionaryVersion}</dd>
      </dl>
      <p><a href={identitySource.url} target="_blank" rel="noreferrer">Open the official GLEIF identity record (new tab)</a></p>
    </details>
    <p><strong>GLEIF LEI reference data:</strong> <a href={approved.termsUrl} target="_blank" rel="noreferrer">GLEIF LEI data terms</a> · <a href={approved.licenceUrl} target="_blank" rel="noreferrer">{approved.licence}</a>.</p>
  </section>;
}
