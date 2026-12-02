import type {FacilityEvidenceRecord} from './fda-facility-evidence';
import {filedCountryChoices,type FiledCountrySelection} from './facility-country-coverage';
import './facility-country-coverage.css';
import {FiledAddressCountryNavigator} from './FiledAddressCountryNavigator';

export function FacilityCountryCoverage({records,selection,choose,outlinesOpen,setOutlinesOpen}:{
  records:FacilityEvidenceRecord[];selection:FiledCountrySelection;choose:(value:FiledCountrySelection)=>void;
  outlinesOpen:boolean;
  setOutlinesOpen:(open:boolean)=>void;
}){
  if(!records.length)return null;
  const choices=filedCountryChoices(records);
  return <div className="facility-country-coverage">
    <fieldset>
      <legend>Filter by filed address country</legend>
      <p>The evidence jurisdiction is US FDA. This filter uses the country on each filed address, not the jurisdiction selector above. Unresolved FEIs are unassigned.</p>
      <div className="facility-country-options">
        {choices.map(c=><button key={c.key} type="button" aria-pressed={c.key===selection}
          onClick={()=>choose(c.key)}>{c.label} ({c.count})</button>)}
      </div>
    </fieldset>
    <FiledAddressCountryNavigator choices={choices} selection={selection} choose={choose}
      open={outlinesOpen} setOpen={setOutlinesOpen}/>
  </div>;
}
