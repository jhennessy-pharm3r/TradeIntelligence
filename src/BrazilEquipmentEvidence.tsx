import {routeHref,type Route} from './model';
import {BrazilOtherRegister} from './BrazilOtherRegister';
import {brazilEquipmentMode,brazilEquipmentEvidence,brazilSourcePin,type BrazilEquipmentRow} from './brazil-anvisa-equipment';

const formatNumber=(value:number)=>value.toLocaleString('en-US');

function RegistrationRow({row}:{row:BrazilEquipmentRow}){
  const headingId='anvisa-equipment-'+row.registrationNumberAsShown;
  return <article className="catalogue-reader" aria-labelledby={headingId}>
    <h4 id={headingId}>{row.commercialLabelAsShown} · registration {row.registrationNumberAsShown}</h4>
    <dl>
      <dt>Technical label as filed</dt><dd>{row.technicalLabelAsShown}</dd>
      <dt>Registration holder as filed</dt><dd>{row.registrationHolderAsShown}</dd>
      <dt>Legal manufacturer as filed</dt><dd>{row.legalManufacturerAsShown}</dd>
      <dt>Legal manufacturer country as filed</dt><dd>{row.legalManufacturerCountryAsShown}</dd>
      <dt>Registration publication date in the source</dt><dd><time dateTime={row.registrationPublicationDate}>{row.registrationPublicationDateAsShown}</time> (day/month/year)</dd>
      <dt>Original locator</dt><dd>CSV physical line {row.physicalLineIncludingHeader}, counting the header as line 1. Anvisa snapshot captured {row.csvCaptureDate} UTC.</dd>
    </dl>
  </article>;
}

export function BrazilEquipmentEvidence({route}:{route:Route}){
  const mode=brazilEquipmentMode(route);
  if(mode==='none')return null;
  const opening=mode==='entry';
  const view=brazilEquipmentEvidence(route);
  const csv=brazilSourcePin('TA_PRODUTO_SAUDE_SITE.csv');
  const dictionary=brazilSourcePin('dictionary.pdf');
  return <><section className="ledger" aria-labelledby="brazil-equipment-title">
    <p className="kicker">SUPPORTING SOURCE EVIDENCE · NOT IN PUBLISHED COUNTS</p>
    <h2 id="brazil-equipment-title">Brazil supporting equipment evidence</h2>
    <p>{opening?'Browse a small set of dated equipment registration rows from Brazil’s Anvisa. They are separate from published findings.':
      'Brazil is the source jurisdiction. The same search text filters the supporting rows below; these rows are not included in published findings, totals or downloads from the Evidence workspace. The separate Products table can export supporting rows.'}</p>
    <p><a href={routeHref({...route,jurisdiction:opening?'BR':'',record:''})}>
      {opening?'View Brazil supporting equipment evidence':'Return to all evidence jurisdictions'}
    </a></p>
    {view&&<>
      <p><strong>Source:</strong> {view.publisher}, Produtos para Saúde Registrados no Brasil.</p>
      <dl>
        <dt>Earlier CSV captured</dt><dd><time dateTime={view.csvRetrievedUtc}>{view.csvRetrievedUtc.replace('T',' ').replace('Z',' UTC')}</time></dd>
        <dt>Data refresh field in the CSV</dt><dd><time dateTime={view.refresh.isoLocalWithoutZone}>{view.refresh.asShown}</time> (month/day/year; timezone not stated)</dd>
        <dt>Tcoag equipment CSV captured</dt><dd><time dateTime={view.tcoagSnapshot.retrievedOnUtc}>{view.tcoagSnapshot.retrievedOnUtc}</time> (UTC)</dd>
        <dt>Tcoag CSV refresh field</dt><dd><time dateTime={view.tcoagSnapshot.refresh.isoLocalWithoutZone}>{view.tcoagSnapshot.refresh.asShown}</time> (month/day/year; timezone not stated)</dd>
        <dt>Stago Brasil holder cohort CSV captured</dt><dd><time dateTime={view.holderSnapshot.retrievedOnUtc}>{view.holderSnapshot.retrievedOnUtc}</time> (UTC)</dd>
        <dt>Holder cohort CSV refresh field</dt><dd><time dateTime={view.holderSnapshot.refresh.isoLocalWithoutZone}>{view.holderSnapshot.refresh.asShown}</time> (month/day/year; timezone not stated)</dd>
      </dl>
      <p>Capture and refresh dates are not registration publication or effective dates. The holder and legal-manufacturer fields are separate reported roles. They do not establish affiliation, a distributor or importer role, a physical site, or a shipment route. These records do not establish current authorization, exact model variants, materials or identity in another market.</p>
      <section aria-labelledby="brazil-anvisa-rows">
        <h3 id="brazil-anvisa-rows">Reviewed Anvisa registration rows</h3>
        <p>The two reviewed Compact Max family labels belong to separate registrations and holders. They do not establish a licence transfer or continuity of the same product.</p>
        {view.rows.some(row=>row.snapshot==='holder'&&row.commercialLabelAsShown.toLowerCase().startsWith('sthemo '))&&
          <p>SthemO 201 and SthemO 301 have separate Brazilian registration numbers. The source does not publish catalogue or UDI identifiers for these rows.</p>}
        {view.rows.length?view.rows.map(row=><RegistrationRow key={row.registrationNumberAsShown} row={row}/>):
          <p className="empty">No supporting Brazil equipment rows match this search.</p>}
      </section>
      {view.controls.length>0&&<section className="catalogue-reader" aria-labelledby="brazil-anvisa-controls">
        <h3 id="brazil-anvisa-controls">Checked exact commercial labels</h3>
        <p>These checks count case-insensitive exact text in the commercial-name field only, not aliases or models. Zero matches do not establish that equipment is absent, unavailable or unlisted under another name.</p>
        <ul>{view.controls.map(control=><li key={control.literal}><strong>{control.literal}</strong> · {control.exactCaseInsensitiveRowsInParsedCommercialField} parsed rows matched.</li>)}</ul>
      </section>}
      <p>{view.attribution}</p>
      <details className="catalogue-reader">
        <summary>Audit source files and snapshot coverage</summary>
        <p>The earlier pinned snapshot has {formatNumber(view.scope.parsedRows)} parsed data rows. Malformed physical line {view.scope.quarantinedLines.join(', ')} was excluded without repair. The literal checks exclude that line and do not establish complete coverage.</p>
        <ul>
          <li><a href={csv.url} target="_blank" rel="noreferrer">Open Anvisa source CSV (new tab)</a><br/>SHA-256: <code>{csv.sha256}</code></li>
          <li><a href={dictionary.url+'#page=5'} target="_blank" rel="noreferrer">Open Anvisa field dictionary, pages 5–6 (new tab)</a><br/>SHA-256: <code>{dictionary.sha256}</code></li>
          <li><a href={view.sourceDescriptionUrl} target="_blank" rel="noreferrer">Read Anvisa’s dataset description (new tab)</a></li>
        </ul>
        <p>The Tcoag snapshot has {formatNumber(view.tcoagSnapshot.scope.parsedRows)} strictly parsed data rows. One malformed physical line ({view.tcoagSnapshot.scope.quarantinedLines.join(', ')}) was excluded without repair. Neither denominator establishes complete coverage.</p>
        <p><a href={view.tcoagSnapshot.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].url} target="_blank" rel="noreferrer">Open Anvisa Tcoag source CSV (new tab)</a><br/>SHA-256: <code>{view.tcoagSnapshot.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].sha256}</code></p>
        <p>The latest holder cohort includes {view.holderSnapshot.scope.equipmentRecords} exact hemostasis instrument registrations. Six were already shown from earlier reviewed captures; five are added here without duplicating those rows. One malformed physical line ({view.holderSnapshot.scope.quarantinedLines.join(', ')}) was excluded without repair.</p>
        <p><a href={view.holderSnapshot.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].url} target="_blank" rel="noreferrer">Open Anvisa holder cohort source CSV (new tab)</a><br/>SHA-256: <code>{view.holderSnapshot.sourcePins['TA_PRODUTO_SAUDE_SITE.csv'].sha256}</code></p>
        <p>The dataset-specific licence version was not verified. <a href={view.policyUrl} target="_blank" rel="noreferrer">Read Anvisa’s open-data policy (new tab)</a>.</p>
      </details>
    </>}
  </section><BrazilOtherRegister route={route}/></>;
}
