import type {Route} from '../model';
import {AnalyticalTable} from './AnalyticalTable';
import {cimtAnnualColumns,cimtAnnualRows,cimtAnnualScope,cimtEquipmentAnnualId,cimtEquipmentContextScope,
  cimtEquipmentData,cimtEquipmentFacets,cimtEquipmentMonthlyId,cimtMonthlyColumns,cimtMonthlyRows,cimtMonthlyScope} from './cimt-equipment-context';

export function CimtEquipmentContext({route}:{route:Route}){
  const scope=cimtEquipmentContextScope(route);
  if(scope==='other-page')return null;
  const hiddenReason=scope==='finding-selected'?'Close the selected finding.':scope==='search-active'
    ?'Clear the published evidence search.':scope==='jurisdiction-selected'?'Choose All in this release under Evidence jurisdiction.':'';
  const {snapshot,archives,metadata}=cimtEquipmentData;
  return <section className="ledger" aria-labelledby="cimt-market-context">
    <p className="kicker">SEPARATE HISTORICAL MARKET CONTEXT</p>
    <h2 id="cimt-market-context" style={{lineHeight:1.2}}>Canadian import context: selected equipment and origins</h2>
    {hiddenReason?<p role="status">Canadian aggregate figures are hidden in this view. {hiddenReason} They do not describe the selected evidence.</p>:<>
      <p><strong>{snapshot.counts.monthlyObserved} of {snapshot.counts.monthlyExpected} monthly slots observed.</strong>{' '}
        France-origin electrocardiograph equipment: November 2024 and the 2024 annual value are unknown, not zero.
        {' '}<span>Market context, not company trade.</span></p>
      <AnalyticalTable id={cimtEquipmentAnnualId} title="Annual values for the selected Canadian imports"
        columns={cimtAnnualColumns} facets={cimtEquipmentFacets} rows={cimtAnnualRows} scope={cimtAnnualScope}
        empty="No selected annual slots match your table filters. This does not establish zero trade."/>
      <details>
        <summary>How to read these figures</summary>
        <p>These values are derived from Statistics Canada’s reported clearance rows for two equipment categories
          and two reported countries of origin: France and Germany, 2024–2025. They are not official printed
          national totals. Reported origin is not the country of export or shipping. Province or territory of
          clearance is not final destination.</p>
        <p>Values are in nominal Canadian dollars, unscaled, on a customs basis (FOB at the place of direct shipment).
          These are fixed archive snapshots, not as-issued monthly releases or current estimates. U.S. FT900
          and Eurostat use different coverage and valuation; these values are not a shared series. Atlas
          geography does not filter these Canadian aggregates.</p>
        <p>No matching row was recorded for France-origin electrocardiograph equipment in November 2024 in the
          reviewed archive. An annual value requires all 12 months. No company trade, route, shipment count,
          importer, product match or tariff is inferred.</p>
      </details>
      <details open>
        <summary>Monthly values and missing slots</summary>
        <AnalyticalTable id={cimtEquipmentMonthlyId} title="Monthly slots for the selected Canadian imports"
          columns={cimtMonthlyColumns} facets={cimtEquipmentFacets} rows={cimtMonthlyRows} scope={cimtMonthlyScope}
          empty="No selected monthly slots match your table filters. This does not establish zero trade."/>
      </details>
      <details>
        <summary>Statistics Canada sources, archive vintages and reuse</summary>
        <p>Source: Statistics Canada, Canadian International Merchandise Trade (CIMT). Adapted under the{' '}
          <a href={snapshot.licence.url} target="_blank" rel="noreferrer">{snapshot.licence.name}</a>.
          Capture: <time dateTime={snapshot.capturedOnUtc}>{snapshot.capturedOnUtc}</time> (UTC).
          The HS6 member is the source; the HS10 member from the same archive is a reconciliation control,
          not an independent estimate. The original source and methods links are optional external audits.</p>
        <ul>{Object.entries(snapshot.categories).map(([code,{labelAsPrinted}])=><li key={code}>HS6 {code} · {labelAsPrinted}</li>)}</ul>
        <ul>{archives.map(archive=><li key={archive.referenceYear}>
          <a href={archive.href} target="_blank" rel="noreferrer">Statistics Canada {archive.referenceYear} original archive</a>
          {' '}· {archive.bytes.toLocaleString('en-CA')} bytes. Archive response Last-Modified{' '}
          <time dateTime={archive.httpLastModifiedUtcAtCapture}>{archive.httpLastModifiedUtcAtCapture}</time>{' '}
          · printed dictionary vintage {archive.dictionaryCodeDateAsPrinted} (YYYYMM). These are source-vintage
          markers, not data months.
          <br/>SHA-256 <code style={{overflowWrap:'anywhere'}}>{archive.sha256}</code>
          <ul>{archive.members.map(member=><li key={member.path}><code style={{overflowWrap:'anywhere'}}>{member.path}</code>
            {' '}· SHA-256 <code style={{overflowWrap:'anywhere'}}>{member.sha256}</code></li>)}</ul>
        </li>)}</ul>
        <p><a href={metadata[0].url} target="_blank" rel="noreferrer">Official open-data catalogue</a>{' · '}
          <a href={metadata[1].url} target="_blank" rel="noreferrer">Official customs-basis methodology</a></p>
      </details>
    </>}
  </section>;
}
