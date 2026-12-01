import {useState,type FormEvent} from 'react';
import {screenUdiLabeler,udiQuestions,udiScreenSources,udiSnapshot,type UdiFacts} from './udi-labeler-screen';
import './fda-role-screen.css';

type Question = Exclude<keyof UdiFacts,'date'>;
const options:Record<Question,[string,string][]> = {
  market:[['us-interstate','U.S. interstate commercial distribution'],['other','Other scope or not established']],
  presentation:[['device-label','Label of a finished physical medical device'],['device-package','Fixed-quantity package of one finished device version or model'],['other','Other, including software-only or a shipping container']],
  role:[['final-label','Causes final labeling for commercial distribution (apply, replace or modify)'],['manufacturer-only','Manufacturing or distribution only; final labeling not established'],['contacts-only','Adds only distributor name and contact details']],
  applicability:[['ordinary-assumed','Assume no exception, alternative, exclusion, timing or enforcement policy changes the baseline'],['possible','An exception, alternative, exclusion, timing or enforcement policy may apply']],
};

export function UdiLabelerScreen(){
  const [facts,setFacts]=useState<UdiFacts>({});
  const [result,setResult]=useState<ReturnType<typeof screenUdiLabeler>>();
  const change=(name:keyof UdiFacts,value:string)=>{setFacts(previous=>({...previous,[name]:value}));setResult(undefined);};
  const submit=(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();setResult(screenUdiLabeler(facts));};
  return <section className="catalogue-reader fda-screen" aria-labelledby="udi-screen-title">
    <h4 id="udi-screen-title">Optional U.S. UDI labeler scenario</h4>
    <p>The device identifier above is an identity record, not FDA approval or proof of a labeling duty. Nothing on this record or in your search fills in the hypothetical answers.</p>
    <details>
      <summary>Open hypothetical UDI screen</summary>
      <p>Checked only for <time dateTime={udiSnapshot}>{udiSnapshot}</time>. That date identifies a reviewed regulatory snapshot, not an effective date for this product or a statement of current law.</p>
      <form onSubmit={submit} autoComplete="off">
        <fieldset><legend>Hypothetical facts only</legend><div className="screen-grid">
          <label>{udiQuestions.date}<input type="date" value={facts.date??''} onChange={e=>change('date',e.target.value)}/></label>
          {(Object.keys(options) as Question[]).map(name=><label key={name}>{udiQuestions[name]}<select value={facts[name]??''} onChange={e=>change(name,e.target.value)}>
            <option value="">Unknown / not entered</option>
            {options[name].map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select></label>)}
        </div></fieldset>
        <p>For the role above, final labeling is intended to reach commercial distribution without later replacement or modification. This screen does not decide exceptions, software labeling, direct marking or actual applicability.</p>
        <div className="screen-actions"><button type="submit">Read hypothetical UDI baseline</button><button type="button" onClick={()=>{setFacts({});setResult(undefined);}}>Reset hypothetical answers</button></div>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {result&&<div className="detail screen-result">
          {result.status==='not-assessed'?<>
            <h5>Not assessed</h5>
            <p>These hypothetical answers do not support showing a conditional result within this narrow screen.</p>
            {!!result.missing.length&&<ul aria-label="Unknown or missing answers">{result.missing.map(field=><li key={field}>{udiQuestions[field]}</li>)}</ul>}
            {!!result.unresolved.length&&<ul aria-label="Conditions not established">{result.unresolved.map(reason=><li key={reason}>{reason}</li>)}</ul>}
          </>:<>
            <h5>General baseline under the assumptions</h5>
            <p>For the hypothetical {result.presentation}, § 801.20(a) sets the general UDI labeling requirement. Separately, § 830.300(a) addresses device-identification information for each version or model required to bear a UDI.</p>
            <p>You assumed that exceptions, alternatives, exclusions, timing and enforcement policies do not change this baseline. This screen did not verify those assumptions.</p>
          </>}
          <p>Not legal advice, an authorization, or a finding about this record, a manufacturer, a labeler, or any shipment.</p>
        </div>}
      </div>
      <details><summary>Reviewed FDA and eCFR sources</summary><ul>{udiScreenSources.map(s=><li key={s.url}>
        <a href={s.url} target="_blank" rel="noreferrer">{s.title} (new tab)</a>
      </li>)}</ul></details>
    </details>
  </section>;
}
