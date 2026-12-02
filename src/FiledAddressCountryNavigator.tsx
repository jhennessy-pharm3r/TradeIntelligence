import {useId} from 'react';
import boundaries from '../lanes/cim-public-country-boundary/country-boundaries.geojson?raw';
import type {filedCountryChoices,FiledCountrySelection} from './facility-country-coverage';
import {boundaryOutlines,filedCountryOutlineChoices} from './filed-address-country-outlines';
import './filed-address-country-navigator.css';

const outlines=(()=>{
  try{return boundaryOutlines(JSON.parse(boundaries));}catch{return new Map();}
})();

export function FiledAddressCountryNavigator({choices,selection,choose,open,setOpen}:{
  choices:ReturnType<typeof filedCountryChoices>;
  selection:FiledCountrySelection;
  choose:(value:FiledCountrySelection)=>void;
  open:boolean;
  setOpen:(value:boolean)=>void;
}){
  const regionId=useId();
  const scoped=filedCountryOutlineChoices(choices,outlines);
  if(!scoped.length)return null;
  return <div className="filed-address-outlines">
    <button className="outline-disclosure" type="button" aria-expanded={open} aria-controls={regionId}
      onClick={()=>setOpen(!open)}>{open?'Hide country outlines':'Show country outlines'}</button>
    <div id={regionId} role="group" aria-label="Country outlines for filed addresses in view" hidden={!open}>
      <p>These outlines filter the same FDA address records. They do not show site locations, company presence or trade routes. Each outline is scaled separately.</p>
      {scoped.some(c=>c.key==='country:FR')&&
        <p>France includes a separate French Guiana inset from the boundary source. It does not indicate an address there.</p>}
      <div className="filed-address-outline-grid">
        {scoped.map(({key,label,count,outline})=><button key={key} type="button"
          aria-label={`Filter filed addresses by ${label} (${count})`} aria-pressed={key===selection}
          onClick={()=>choose(key)}>
          <svg viewBox="0 0 120 64" aria-hidden="true" focusable="false">
            <path className="country-shape" d={outline.main} fillRule="evenodd"/>
            {outline.inset&&<>
              <rect x="81" y="11" width="38" height="42" rx="3" className="inset-frame" />
              <path className="country-shape inset-shape" d={outline.inset} fillRule="evenodd" />
            </>}
          </svg>
          <span>{label} ({count})</span>
        </button>)}
      </div>
      <p>Made with Natural Earth 1:110m Admin 0 Countries v5.1.1. Boundaries are generalized and de facto.</p>
    </div>
  </div>;
}
