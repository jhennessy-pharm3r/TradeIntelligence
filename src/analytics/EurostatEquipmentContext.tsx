import type {Route} from '../model';
import {AnalyticalTable} from './AnalyticalTable';
import {eurostatEquipmentAudits,eurostatEquipmentColumns,eurostatEquipmentFacets,eurostatEquipmentMetadata,
  eurostatEquipmentRows,eurostatEquipmentScope,eurostatEquipmentContextScope,eurostatEquipmentTableId,eurostatEquipmentTitle} from './eurostat-equipment-context';

/** An independent market context. Do not mount inside a company- or country-filtered result. */
export function EurostatEquipmentContext({route}:{route:Route}){
  const scope=eurostatEquipmentContextScope(route);
  if(scope==='other-page')return null;
  const hiddenReason=scope==='finding-selected'?'Close the selected finding.':scope==='search-active'
    ?'Clear the published evidence search.':scope==='jurisdiction-selected'?'Choose All in this release under Evidence jurisdiction.':'';
  return <section className="ledger" aria-labelledby="eurostat-market-context">
    <p className="kicker">SEPARATE HISTORICAL MARKET CONTEXT</p>
    <h2 id="eurostat-market-context">EU import context: selected equipment</h2>
    {hiddenReason?<p role="status">EU aggregate figures are hidden in this view. {hiddenReason} They do not describe the selected evidence.</p>:<>
      <p><strong>EU market context, not company trade.</strong> Eurostat reports annual imports into the fixed EU-27
        aggregate from Extra-EU27 (from 2020), 2021–2025. Values are in current-price euros,
        using Eurostat’s statistical border value (CIF basis for imports).</p>
      <p>One revised dataset snapshot (not a first-published series or a 2026 estimate). Source update:
        {' '}<time dateTime={eurostatEquipmentMetadata.sourceUpdated.replace(/([+-]\d{2})(\d{2})$/,'$1:$2')}>{eurostatEquipmentMetadata.sourceUpdated}</time>.
        {' '}Eurostat Comext {eurostatEquipmentMetadata.dataflow} v{eurostatEquipmentMetadata.edition};
        data structure v{eurostatEquipmentMetadata.structureVersion}. It does not share a scale, category, or
        reporting geography with U.S. FT900 market context. Atlas geography does not filter these EU-wide values.</p>
      <AnalyticalTable id={eurostatEquipmentTableId} title={eurostatEquipmentTitle}
        columns={eurostatEquipmentColumns} facets={eurostatEquipmentFacets} rows={eurostatEquipmentRows}
        scope={eurostatEquipmentScope}
        empty="No rows from these two selected categories match your table filters. This does not establish zero trade."/>
      <details>
        <summary>Eurostat source and reuse</summary>
        <p>Eurostat source credit. Two official dissemination formats agree on all ten values; only scoped
          published statistical data and minimal provenance are used. Exact project capture date:
          {' '}<time dateTime={eurostatEquipmentMetadata.retrievedOn}>{eurostatEquipmentMetadata.retrievedOn}</time> (UTC).
          The originals below are optional external audit links.</p>
        <ul>{eurostatEquipmentAudits.map(source=><li key={source.href}>
          <a href={source.href} target="_blank" rel="noreferrer">{source.label}</a>
          {source.sha256&&<> · SHA-256 <code style={{overflowWrap:'anywhere'}}>{source.sha256}</code></>}
        </li>)}</ul>
      </details>
    </>}
  </section>;
}
