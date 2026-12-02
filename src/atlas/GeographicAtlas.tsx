import {useId,useState} from 'react';
import type {Release,Route} from '../model';
import {AtlasMap} from './AtlasMap';
import {atlasPages,defaultAtlasLayer,geographyName,selectAtlasCohort,type AtlasLayerId,type AtlasRow} from './geographic-atlas-model';
import leafletNotice from './leaflet-notice.txt?raw';
import './geographic-atlas.css';

const noColor='#91a3a3';
const paints:Record<AtlasLayerId,string>={
  'filed-address':'#70a6a3','market-register':'#6385a9','reported-market-role':'#a58ab1','refusal-jurisdiction':'#ce8c70',
  'national-context':'#baac79','operating-site':noColor,'company-trade':noColor,'upstream-reported':noColor,'hazard':noColor,
};
const matches=(row:AtlasRow,query:string)=>!query||[row.label,row.country??'',geographyName(row.country),row.id,row.publisher].some(x=>x.toLowerCase().includes(query));

function evidenceHref(href:string,country:string){
  const [page,query]=href.split('?');
  if(!/^[A-Z]{2}$/.test(country)||(page!=='#/organization'&&page!=='#/trade'))return href;
  const params=new URLSearchParams(query);
  params.set('geo',country);
  return page+'?'+params.toString();
}

type Props={release:Release;route:Route;country:string;onCountryChange:(country:string)=>void};
export function GeographicAtlas({release,route,country,onCountryChange}:Props){
  const id=useId();
  const [active,setActive]=useState<{page:Route['page'];layer:AtlasLayerId}>();
  const [expanded,setExpanded]=useState(false);
  const [search,setSearch]=useState('');
  if(!atlasPages.some(page=>page===route.page)||route.record)return null;
  const layers=selectAtlasCohort(release,route,country);
  const activeLayer=active?.page===route.page?active.layer:defaultAtlasLayer(route.page);
  const layer=layers.find(l=>l.id===activeLayer)!;
  const query=search.trim().toLowerCase();
  const searched=layer.rows.filter(row=>matches(row,query));
  const displayed=layer.inCountry.filter(row=>matches(row,query));
  const keys=[...new Set(searched.flatMap(row=>row.country?[row.country]:[]))].sort((a,b)=>geographyName(a).localeCompare(geographyName(b)));
  const mapped=new Set(keys);
  const apply=(value:string)=>onCountryChange(country===value?'':value);

  return <section className="geographic-atlas" aria-labelledby={id+'heading'}>
    <header className="atlas-heading">
      <div>
        <p className="atlas-kicker">GEOGRAPHIC INTELLIGENCE</p>
        <h2 id={id+'heading'}>Global evidence atlas</h2>
        <p>Compare what the sources document. A shaded country is not a site, shipment or sales market.</p>
      </div>
      <button type="button" aria-expanded={expanded} aria-controls={id+'atlas-body'} onClick={()=>setExpanded(!expanded)}>
        {expanded?'Compact view':'Expand map'}
      </button>
    </header>
    <div id={id+'atlas-body'} className={'atlas-body'+(expanded?' atlas-expanded':'')}>
      <div className="atlas-controls">
        <label>Evidence layer <select value={activeLayer} onChange={e=>setActive({page:route.page,layer:e.currentTarget.value as AtlasLayerId})}>
          {layers.map(l=><option key={l.id} value={l.id}>{l.label}{l.state==='not-assessed'?' · not assessed':''}</option>)}
        </select></label>
        <label>Search atlas evidence <input value={search} onChange={e=>setSearch(e.currentTarget.value)} placeholder="Country, record or source" type="search"/></label>
        {search&&<button type="button" onClick={()=>setSearch('')}>Clear atlas search</button>}
      </div>
      <div className="atlas-main">
        <div>
          <h3 className="atlas-kicker" id={id+'map-assisted'}>{layer.label} · map</h3>
          <AtlasMap countries={mapped} country={country} color={paints[layer.id]} expanded={expanded}
            labelledBy={id+'map-assisted'} describedBy={id+'map-help'} onSelect={apply}/>
          <div className="atlas-legend">
            <span><i style={{background:paints[layer.id]}}/> {layer.label}</span>
            <span><i className="atlas-legend-neutral"/> No qualifying evidence in this view, not absence</span>
          </div>
          <p className="atlas-help" id={id+'map-help'}>Pan by dragging or using arrow keys; + and − zoom. Country buttons and the table work without the map.</p>
        </div>
        <div className="atlas-side">
          <h3>Evidence by country</h3>
          <p className="atlas-scope">{layer.note}</p>
          <div className="atlas-country-buttons" role="group" aria-label="Atlas country selection">
            <button type="button" aria-pressed={!country} onClick={()=>onCountryChange('')}>All countries</button>
            {keys.map(key=><button key={key} type="button" aria-pressed={country===key} onClick={()=>apply(key)}>{geographyName(key)}</button>)}
            {country&&!mapped.has(country)&&<span>{geographyName(country)} selected outside this layer</span>}
          </div>
          <div role="status" className="atlas-results">
            {layer.state==='not-assessed'?'Not assessed. No eligible geographic rows to map.':
              layer.state==='outside-filter'?'This layer does not apply to the current evidence filters.':
              !displayed.length?'No matching rows in this reviewed layer. Not evidence of absence.':
              `${displayed.length} atlas ${displayed.length===1?'row':'rows'} · ${country?geographyName(country):'all applicable countries'}`}
          </div>
          {displayed.length>0&&<div className="atlas-table-wrap">
            <table className="atlas-table">
              <caption>Geography, role and source evidence</caption>
              <thead><tr><th scope="col">Geography</th><th scope="col">Evidence record</th></tr></thead>
              <tbody>{displayed.map(row=><tr key={row.id}>
                <th scope="row">{row.country?
                  <button type="button" aria-pressed={country===row.country} onClick={()=>apply(row.country!)}>{geographyName(row.country)}</button>
                  :'Unassigned'}<small>{row.role}</small></th>
                <td><a href={evidenceHref(row.href,country)} data-finding-opener={'atlas:'+layer.id+':'+row.id}>{row.label}</a>
                  {row.measure&&<small>{row.measure.matching} of {row.measure.reviewed} reviewed {row.measure.unit}</small>}
                  <details>
                    <summary>Source and scope</summary>
                    <p>{row.publisher} · {row.locator}</p>
                    <p>{row.dateLabel}: {row.date?<time dateTime={row.date}>{row.date}</time>:'Not supplied'}</p>
                    <p>Grain: {row.grain}.</p><p>{row.limit}</p>
                  </details></td>
              </tr>)}</tbody>
            </table>
          </div>}
        </div>
      </div>
    </div>
    <p className="atlas-attribution">Made with <a href="https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/" target="_blank" rel="noreferrer">Natural Earth</a> v5.1.1 · public domain, generalized de facto boundaries, not legal borders. Shading France includes its source’s separate French Guiana shape; the address rows themselves do not indicate a site there. Map engine: Leaflet 1.9.4.</p>
    <details className="atlas-licence"><summary>Read the map engine licence</summary><pre>{leafletNotice}</pre></details>
  </section>;
}
