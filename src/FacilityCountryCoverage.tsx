import type {FacilityEvidenceRecord} from './fda-facility-evidence';
import {filedCountryChoices,type FiledCountrySelection} from './facility-country-coverage';
import './facility-country-coverage.css';

export function FacilityCountryCoverage({records,selection,choose}:{
  records:FacilityEvidenceRecord[];selection:FiledCountrySelection;choose:(value:FiledCountrySelection)=>void;
}){
  if(!records.length)return null;
  return <div className="facility-country-coverage">
    <fieldset>
      <legend>Filter by filed address country</legend>
      <p>The evidence jurisdiction is US FDA. This filter uses the country on each filed address, not the jurisdiction selector above. Unresolved FEIs are unassigned.</p>
      <div className="facility-country-options">
        {filedCountryChoices(records).map(c=><button key={c.key} type="button" aria-pressed={c.key===selection}
          onClick={()=>choose(c.key)}>{c.label} ({c.count})</button>)}
      </div>
    </fieldset>
  </div>;
}
