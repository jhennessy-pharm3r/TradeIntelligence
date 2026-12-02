import type {AtlasLayer,AtlasLayerId} from './geographic-atlas-model';

export function AtlasLayerGuide({layers,active,onSelect}:{layers:AtlasLayer[];active:AtlasLayerId;onSelect:(id:AtlasLayerId)=>void}){
  return <details className="atlas-layer-guide">
    <summary>Compare layer eligibility</summary>
    <p>Counts in the evidence table apply only to that layer. These statuses do not describe the company’s full footprint.</p>
    <table>
      <caption>What qualifies for each geography role</caption>
      <thead><tr><th scope="col">Layer</th><th scope="col">Status and evidence needed</th></tr></thead>
      <tbody>{layers.map(layer=><tr key={layer.id}>
        <th scope="row"><button type="button" aria-pressed={layer.id===active} onClick={()=>onSelect(layer.id)}>{layer.label}</button></th>
        <td><strong>{layer.state==='not-assessed'?'Not assessed':layer.state==='outside-filter'?'Outside evidence filters':
          layer.rule.geometry==='administrative-point'?'Administrative point only':'Country context only'}</strong>
          <span>{layer.rule.criterion}</span></td>
      </tr>)}</tbody>
    </table>
  </details>;
}
